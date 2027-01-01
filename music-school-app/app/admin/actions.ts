"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireAdmin } from "@/lib/portal/auth";
import { createServiceSupabase } from "@/lib/portal/supabase-server";
import { allRoadmapSlugs } from "@/lib/roadmap";
import { listAssignments, listTeachers } from "@/lib/portal/people";
import type { FormState } from "@/lib/portal/types";

function text(formData: FormData, name: string, max = 500) {
  return String(formData.get(name) ?? "").trim().slice(0, max);
}

function instrumentsFrom(formData: FormData) {
  const valid = new Set(allRoadmapSlugs());
  return formData.getAll("instruments").map(String).filter((s) => valid.has(s));
}

/**
 * Saves who teaches the student on each instrument. When an instrument changes
 * hands, its lessons still to come go to the new instructor.
 */
async function saveTeachers(supabase: SupabaseClient, student_id: string, formData: FormData) {
  const teachers = new Set((await listTeachers(supabase)).map((t) => t.slug));
  const wanted = new Map(instrumentsFrom(formData).map((slug) => [slug, text(formData, `teacher:${slug}`)] as const).filter(([, t]) => teachers.has(t)));
  const before = await listAssignments(supabase, { student: student_id });
  const gone = before.filter((a) => !wanted.has(a.instrument)).map((a) => a.instrument);
  const changed = [...wanted].filter(([instrument, instructor]) => before.find((a) => a.instrument === instrument)?.instructor !== instructor);

  if (gone.length) {
    const { error } = await supabase.from("student_instructors").delete().eq("student_id", student_id).in("instrument", gone);
    if (error) return { error: error.message, moved: 0 };
  }
  let moved = 0;
  for (const [instrument, instructor] of changed) {
    const { error } = await supabase.from("student_instructors").upsert({ student_id, instrument, instructor });
    if (error) return { error: error.message, moved };
    const previous = before.find((a) => a.instrument === instrument)?.instructor;
    if (!previous) continue;
    const { data } = await supabase
      .from("lessons")
      .update({ instructor })
      .match({ student_id, instrument, instructor: previous, status: "scheduled" })
      .gte("starts_at", new Date().toISOString())
      .select("id");
    moved += data?.length ?? 0;
  }
  return { error: null, moved };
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
    return { error: "Adding students needs SUPABASE_SERVICE_ROLE_KEY set in Netlify. See the setup steps in the README." };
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
  const saved = await saveTeachers(supabase, data.user.id, formData);
  if (saved.error) return { error: `${fullName} was added, but their instructor wasn't saved: ${saved.error}` };
  // Added from a website form: that enrolment is now dealt with.
  const form = text(formData, "form", 36);
  if (/^[0-9a-f-]{36}$/i.test(form)) await supabase.from("form_submissions").update({ status: "handled" }).eq("id", form);
  refresh();
  redirect(`/admin/students/${data.user.id}?added=1`);
}

export async function updateStudent(id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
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
  const saved = await saveTeachers(supabase, id, formData);
  if (saved.error) return { error: saved.error };
  refresh();
  return { error: null, ok: saved.moved ? `Saved. ${saved.moved} upcoming ${saved.moved === 1 ? "lesson" : "lessons"} moved to the new instructor.` : "Saved." };
}
