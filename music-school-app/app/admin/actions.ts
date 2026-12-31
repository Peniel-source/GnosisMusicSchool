"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/portal/auth";
import { createServiceSupabase } from "@/lib/portal/supabase-server";
import { allRoadmapSlugs, slugToRoadmap } from "@/lib/roadmap";
import { milestoneKey } from "@/lib/portal/progress";
import { ghanaLocalToIso } from "@/lib/portal/format";
import { getInstructors } from "@/lib/instructors-server";
import type { LessonStatus } from "@/lib/portal/types";

export type FormState = { error: string | null; ok?: string };

const LOCATIONS = ["Studio", "Home", "Online"];
const STATUSES: LessonStatus[] = ["scheduled", "attended", "absent", "cancelled"];

function text(formData: FormData, name: string, max = 500) {
  return String(formData.get(name) ?? "").trim().slice(0, max);
}

function instrumentsFrom(formData: FormData) {
  const valid = new Set(allRoadmapSlugs());
  return formData.getAll("instruments").map(String).filter((s) => valid.has(s));
}

async function instructorFrom(formData: FormData) {
  const slug = text(formData, "instructor");
  return (await getInstructors()).some((i) => i.slug === slug) ? slug : "";
}

function refresh() {
  revalidatePath("/admin", "layout");
  revalidatePath("/portal", "layout");
}

// ── Students ───────────────────────────────────────────────────────────────

export async function createStudent(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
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
      instructor: await instructorFrom(formData),
    },
  });
  if (error) {
    return { error: /already been registered|already exists/i.test(error.message) ? "A student with that email already exists." : error.message };
  }
  // Added from a website form: that enrolment is now dealt with.
  const form = text(formData, "form", 36);
  if (/^[0-9a-f-]{36}$/i.test(form)) await supabase.from("form_submissions").update({ status: "handled" }).eq("id", form);
  refresh();
  redirect(`/admin/students/${data.user.id}?added=1`);
}

export async function updateStudent(id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, profile: me } = await requireAdmin();
  const role = text(formData, "role") === "admin" ? "admin" : "student";
  const active = formData.get("active") === "on";
  if (id === me.id && (role !== "admin" || !active)) {
    return { error: "You can't remove your own admin access or deactivate yourself." };
  }
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: text(formData, "full_name", 120),
      phone: text(formData, "phone", 40),
      instruments: instrumentsFrom(formData),
      instructor: await instructorFrom(formData),
      notes: text(formData, "notes", 2000),
      role,
      active,
    })
    .eq("id", id);
  if (error) return { error: error.message };
  refresh();
  return { error: null, ok: "Saved." };
}

export async function toggleStudentMilestone(studentId: string, instrument: string, key: string, done: boolean) {
  const { supabase, profile: me } = await requireAdmin();
  const roadmap = slugToRoadmap(instrument);
  if (!roadmap?.phases.some((p) => p.milestones.some((m) => milestoneKey(p.number, m.title) === key))) {
    return { error: "Unknown milestone." };
  }
  const { error } = done
    ? await supabase.from("milestone_progress").upsert({ student_id: studentId, instrument, milestone_key: key, marked_by: me.id }, { ignoreDuplicates: true })
    : await supabase.from("milestone_progress").delete().match({ student_id: studentId, instrument, milestone_key: key });
  if (error) return { error: error.message };
  refresh();
  return { error: null };
}

// ── Lessons + attendance ───────────────────────────────────────────────────

export async function addLessons(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const studentId = text(formData, "student_id");
  const when = text(formData, "starts_at");
  const repeat = Math.min(Math.max(Number(formData.get("repeat_weeks") || 1), 1), 26);
  const location = text(formData, "location");
  if (!studentId) return { error: "Pick a student." };
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(when)) return { error: "Pick a date and time." };
  if (!LOCATIONS.includes(location)) return { error: "Pick a location." };

  const instructor = await instructorFrom(formData);
  const first = new Date(ghanaLocalToIso(when));
  const rows = Array.from({ length: repeat }, (_, i) => ({
    student_id: studentId,
    starts_at: new Date(first.getTime() + i * 7 * 86400000).toISOString(),
    instrument: text(formData, "instrument"),
    instructor,
    location,
    notes: text(formData, "notes", 1000),
  }));
  const { error } = await supabase.from("lessons").insert(rows);
  if (error) return { error: error.message };
  refresh();
  return { error: null, ok: repeat > 1 ? `Added ${repeat} weekly lessons.` : "Lesson added." };
}

export async function setLessonStatus(id: string, status: LessonStatus) {
  const { supabase } = await requireAdmin();
  if (!STATUSES.includes(status)) return;
  await supabase.from("lessons").update({ status }).eq("id", id);
  refresh();
}

export async function updateLessonNotes(id: string, formData: FormData) {
  const { supabase } = await requireAdmin();
  await supabase.from("lessons").update({ notes: text(formData, "notes", 1000) }).eq("id", id);
  refresh();
}

export async function deleteLesson(id: string) {
  const { supabase } = await requireAdmin();
  await supabase.from("lessons").delete().eq("id", id);
  refresh();
}

// ── Announcements ──────────────────────────────────────────────────────────

export async function postAnnouncement(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, profile } = await requireAdmin();
  const title = text(formData, "title", 140);
  if (!title) return { error: "Add a title." };
  const { error } = await supabase
    .from("announcements")
    .insert({ title, body: text(formData, "body", 4000), created_by: profile.id });
  if (error) return { error: error.message };
  refresh();
  return { error: null, ok: "Posted. Students will see it on their portal." };
}

export async function deleteAnnouncement(id: string) {
  const { supabase } = await requireAdmin();
  await supabase.from("announcements").delete().eq("id", id);
  refresh();
}
