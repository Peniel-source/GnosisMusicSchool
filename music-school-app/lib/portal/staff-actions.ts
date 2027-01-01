"use server";

import { revalidatePath } from "next/cache";
import { requireStaff } from "./auth";
import { formatSlot, ghanaLocalToIso } from "./format";
import { listSlots } from "./people";
import { milestoneKey } from "./progress";
import { slugToRoadmap } from "@/lib/roadmap";
import { getSettings } from "@/lib/settings-server";
import type { FormState, LessonStatus } from "./types";

/**
 * What both the super admin and instructors do with students. Each runs as
 * the signed-in person, so the rules in supabase/staff.sql keep instructors
 * to their own students and lessons, whatever is sent here.
 */

const LOCATIONS = ["Studio", "Home", "Online"];
const STATUSES: LessonStatus[] = ["scheduled", "attended", "absent", "cancelled"];
const UUID = /^[0-9a-f-]{36}$/i;
const LOCAL_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

const text = (formData: FormData, name: string, max = 500) => String(formData.get(name) ?? "").trim().slice(0, max);

function refresh() {
  revalidatePath("/admin", "layout");
  revalidatePath("/teach", "layout");
  revalidatePath("/portal", "layout");
}

/** Database refusals read like code. Say what they mean. */
const plain = (error: { code?: string; message: string }) =>
  error.code === "42501" ? "You can only do this for your own students." : error.message;

export async function addLessons(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, profile } = await requireStaff();
  // "student|instrument" from an instructor's list, or two separate fields.
  const [pairStudent, pairInstrument] = text(formData, "lesson_for").split("|");
  const student_id = pairStudent || text(formData, "student_id");
  const instrument = pairInstrument ?? text(formData, "instrument");
  const when = text(formData, "starts_at");
  const repeat = Math.min(Math.max(Math.round(Number(formData.get("repeat_weeks"))) || 1, 1), 26);
  const location = text(formData, "location");
  if (!UUID.test(student_id)) return { error: "Pick a student." };
  if (!LOCAL_TIME.test(when)) return { error: "Pick a date and time." };
  if (!LOCATIONS.includes(location)) return { error: "Pick a location." };
  if (instrument && !slugToRoadmap(instrument)) return { error: "Pick an instrument." };

  let instructor = profile.teaches_as ?? "";
  if (profile.role === "admin" && !pairStudent) {
    const chosen = text(formData, "instructor");
    const { data: usual } = await supabase.from("student_instructors").select("instructor").match({ student_id, instrument }).maybeSingle();
    instructor = chosen || usual?.instructor || "";
  }
  if (profile.role === "instructor") {
    if (!instructor) return { error: "Your login isn't linked to an instructor yet. Ask the school to link it under Access." };
    if (!(await getSettings()).switches.instructorsCanBook) return { error: "The school is booking lessons itself at the moment. Ask the office to add this one." };
  }

  const first = new Date(ghanaLocalToIso(when));
  const { error } = await supabase.from("lessons").insert(
    Array.from({ length: repeat }, (_, i) => ({
      student_id,
      starts_at: new Date(first.getTime() + i * 7 * 86400000).toISOString(),
      instrument,
      instructor,
      location,
      notes: text(formData, "notes", 1000),
    })),
  );
  if (error) return { error: plain(error) };
  refresh();

  const slots = instructor ? await listSlots(supabase, instructor) : [];
  const day = slots.filter((s) => s.weekday === first.getUTCDay());
  const minute = first.getUTCHours() * 60 + first.getUTCMinutes();
  const outside = slots.length > 0 && !day.some((s) => minute >= s.starts && minute < s.ends);
  const done = repeat > 1 ? `Added ${repeat} weekly lessons.` : "Lesson added.";
  return { error: null, ok: outside ? `${done} Note: that is outside the instructor's free hours${day.length ? ` (${day.map(formatSlot).join(", ")})` : " for that day"}.` : done };
}

export async function setLessonStatus(id: string, status: LessonStatus) {
  const { supabase } = await requireStaff();
  if (!STATUSES.includes(status) || !UUID.test(id)) return;
  await supabase.from("lessons").update({ status }).eq("id", id);
  refresh();
}

/** Moves a lesson, or changes the note the student sees. */
export async function updateLesson(id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireStaff();
  const when = text(formData, "starts_at");
  if (!UUID.test(id) || !LOCAL_TIME.test(when)) return { error: "Pick a date and time." };
  const { data, error } = await supabase.from("lessons").update({ starts_at: ghanaLocalToIso(when), notes: text(formData, "notes", 1000) }).eq("id", id).select("id");
  if (error || !data?.length) return { error: error ? plain(error) : "You can only change your own lessons." };
  refresh();
  return { error: null, ok: "Saved. The student sees it now." };
}

export async function deleteLesson(id: string) {
  const { supabase } = await requireStaff();
  if (!UUID.test(id)) return;
  await supabase.from("lessons").delete().eq("id", id);
  refresh();
}

export async function toggleStudentMilestone(student_id: string, instrument: string, key: string, done: boolean) {
  const { supabase, profile } = await requireStaff();
  const roadmap = slugToRoadmap(instrument);
  if (!UUID.test(student_id) || !roadmap?.phases.some((p) => p.milestones.some((m) => milestoneKey(p.number, m.title) === key))) return { error: "Unknown milestone." };
  const { error } = done
    ? await supabase.from("milestone_progress").upsert({ student_id, instrument, milestone_key: key, marked_by: profile.id }, { ignoreDuplicates: true })
    : await supabase.from("milestone_progress").delete().match({ student_id, instrument, milestone_key: key });
  if (error) return { error: plain(error) };
  refresh();
  return { error: null };
}

export async function addNote(student_id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, profile } = await requireStaff();
  const body = text(formData, "body", 4000);
  if (!body) return { error: "Write something first." };
  const { error } = await supabase.from("student_notes").insert({
    student_id,
    author_id: profile.id,
    body,
    office_only: profile.role === "admin" && formData.get("office_only") === "on",
  });
  if (error) return { error: plain(error) };
  refresh();
  return { error: null, ok: "Note saved." };
}

export async function deleteNote(id: string) {
  const { supabase } = await requireStaff();
  if (!UUID.test(id)) return;
  await supabase.from("student_notes").delete().eq("id", id);
  refresh();
}

/** From the control room: to the whole school. From the instructor portal: to that instructor's students. */
export async function postAnnouncement(toOwnStudents: boolean, _prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, profile } = await requireStaff();
  const title = text(formData, "title", 140);
  if (!title) return { error: "Add a title." };
  const own = toOwnStudents || profile.role === "instructor";
  if (own && !profile.teaches_as) return { error: "Your login isn't linked to an instructor yet. Ask the school to link it under Access." };
  const { error } = await supabase.from("announcements").insert({
    title,
    body: text(formData, "body", 4000),
    created_by: profile.id,
    ...(own && { instructor: profile.teaches_as }),
  });
  if (error) return { error: plain(error) };
  refresh();
  return { error: null, ok: own ? "Sent. Your students see it in their studio." : "Posted. Every student sees it in their studio." };
}

export async function deleteAnnouncement(id: string) {
  const { supabase } = await requireStaff();
  if (!UUID.test(id)) return;
  await supabase.from("announcements").delete().eq("id", id);
  refresh();
}
