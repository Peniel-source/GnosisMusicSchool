"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireAdmin } from "@/lib/portal/auth";
import { createServiceSupabase } from "@/lib/portal/supabase-server";
import { allRoadmapSlugs } from "@/lib/roadmap";
import { listAssignments, listTeachers } from "@/lib/portal/people";
import { studentsGiven, studentsLeft, studiesChanged, welcomed } from "@/lib/email/events";
import { roadmapLabel } from "@/lib/portal/progress";
import type { FormState, Lesson } from "@/lib/portal/types";

function text(formData: FormData, name: string, max = 500) {
  return String(formData.get(name) ?? "").trim().slice(0, max);
}

function instrumentsFrom(formData: FormData) {
  const valid = new Set(allRoadmapSlugs());
  return formData.getAll("instruments").map(String).filter((s) => valid.has(s));
}

/**
 * Saves what the student learns and who teaches each instrument, and brings the
 * lessons still to come in line, so every portal shows the same. Swapping one
 * instrument for another takes its lessons along. Removing one cancels them.
 */
async function saveStudies(supabase: SupabaseClient, student_id: string, formData: FormData, old: string[]) {
  const teachers = new Set((await listTeachers(supabase)).map((t) => t.slug));
  const now = instrumentsFrom(formData);
  const wanted = new Map(now.map((slug) => [slug, text(formData, `teacher:${slug}`)] as const).filter(([, t]) => teachers.has(t)));
  const before = await listAssignments(supabase, { student: student_id });
  const had = (instrument: string) => before.find((a) => a.instrument === instrument)?.instructor ?? "";

  const removed = old.filter((i) => !now.includes(i)), added = now.filter((i) => !old.includes(i));
  const swap = removed.length === 1 && added.length === 1;
  const changed = now.filter((i) => (wanted.get(i) ?? "") !== had(i));
  const notes: string[] = [];
  const upcoming = (values: Partial<Lesson>, match: Partial<Lesson>) =>
    supabase.from("lessons").update(values).match({ student_id, status: "scheduled", ...match }).gte("starts_at", new Date().toISOString()).select("id");
  const lessons = (n: number, instrument: string, one: string, many: string) => `${n} upcoming ${roadmapLabel(instrument)} ${n === 1 ? `lesson ${one}` : `lessons ${many}`}`;

  for (const instrument of removed) {
    const { data, error } = await upcoming(swap ? { instrument: added[0], instructor: wanted.get(added[0]) ?? "" } : { status: "cancelled" }, { instrument });
    if (error) return { error: error.message };
    if (data.length && swap) notes.push(`${lessons(data.length, instrument, "is", "are")} now ${roadmapLabel(added[0])}.`);
    else if (data.length) notes.push(`${lessons(data.length, instrument, "was", "were")} cancelled.`);
  }
  const affected = notes.length > 0;
  for (const instrument of changed) {
    const instructor = wanted.get(instrument) ?? "";
    const { data, error } = await upcoming({ instructor }, { instrument, instructor: had(instrument) });
    if (error) return { error: error.message };
    if (data.length) notes.push(instructor ? `${lessons(data.length, instrument, "goes", "go")} to the new instructor.` : `${lessons(data.length, instrument, "has", "have")} no instructor yet.`);
  }

  const gone = before.filter((a) => !wanted.has(a.instrument)).map((a) => a.instrument);
  if (gone.length) {
    const { error } = await supabase.from("student_instructors").delete().eq("student_id", student_id).in("instrument", gone);
    if (error) return { error: error.message };
  }
  const given = changed.flatMap((instrument) => (wanted.has(instrument) ? [{ student_id, instrument, instructor: wanted.get(instrument)! }] : []));
  if (given.length) {
    const { error } = await supabase.from("student_instructors").upsert(given);
    if (error) return { error: error.message };
  }
  return {
    error: null,
    notes,
    given,
    left: before.filter((a) => wanted.get(a.instrument) !== a.instructor),
    different: removed.length + added.length + changed.length > 0,
    /** Lessons were switched or cancelled, which the student always hears about. */
    affected,
  };
}

function refresh() {
  revalidatePath("/admin", "layout");
  revalidatePath("/teach", "layout");
  revalidatePath("/portal", "layout");
}

export async function createStudent(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, profile: me } = await requireAdmin();
  const service = createServiceSupabase();
  if (!service) {
    return { error: "Adding students needs SUPABASE_SERVICE_ROLE_KEY on the website's host. See supabase/SETUP.md." };
  }
  const email = text(formData, "email").toLowerCase();
  const fullName = text(formData, "full_name", 120);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid email address." };
  if (!fullName) return { error: "Enter the student's name." };

  const { data, error } = await service.auth.admin.createUser({
    email,
    email_confirm: true,
    user_metadata: {
      full_name: fullName,
      phone: text(formData, "phone", 40),
      instruments: instrumentsFrom(formData),
      added_by: me.id,
    },
  });
  if (error) {
    return { error: /already been registered|already exists/i.test(error.message) ? "A student with that email already exists." : error.message };
  }
  welcomed(data.user.id);
  const saved = await saveStudies(supabase, data.user.id, formData, []);
  if (saved.error !== null) return { error: `${fullName} was added, but their instructor wasn't saved: ${saved.error}` };
  studentsGiven(saved.given);
  // Added from a website form: that enrolment is now dealt with.
  const form = text(formData, "form", 36);
  if (/^[0-9a-f-]{36}$/i.test(form)) await supabase.from("form_submissions").update({ status: "handled" }).eq("id", form);
  refresh();
  redirect(`/admin/students/${data.user.id}?added=1`);
}

export async function updateStudent(id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const { data: before } = await supabase.from("profiles").select("instruments").eq("id", id).eq("role", "student").maybeSingle();
  if (!before) return { error: "That student couldn't be found." };
  // Lessons and instructors first: if a step fails, saving again still knows what changed.
  const saved = await saveStudies(supabase, id, formData, before.instruments);
  if (saved.error !== null) return { error: saved.error };
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: text(formData, "full_name", 120),
      phone: text(formData, "phone", 40),
      instruments: instrumentsFrom(formData),
      active: formData.get("active") === "on",
    })
    .eq("id", id)
    .eq("role", "student");
  if (error) return { error: error.message };
  studentsGiven(saved.given);
  studentsLeft(saved.left);
  if (saved.different) studiesChanged([id], saved.notes.join(" "), saved.affected);
  refresh();
  return { error: null, ok: ["Saved.", ...saved.notes].join(" ") };
}
