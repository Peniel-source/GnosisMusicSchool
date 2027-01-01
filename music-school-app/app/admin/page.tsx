import { requireAdmin } from "@/lib/portal/auth";
import { buildControl, type LessonRecord } from "@/lib/portal/control";
import { getSubmissions } from "@/lib/portal/forms";
import { daysAgoInGhana } from "@/lib/portal/format";
import { listTeachers } from "@/lib/portal/people";
import ControlRoom from "@/components/control/ControlRoom";
import type { PracticeLog, Profile } from "@/lib/portal/types";
import { setLessonStatus } from "@/lib/portal/staff-actions";
import { setSubmissionStatus } from "./forms/actions";

export default async function AdminHome() {
  const { supabase, profile } = await requireAdmin();
  const now = new Date();
  const from = daysAgoInGhana(27);
  // Supabase returns at most 1,000 rows at a time, so the long lists come in parts.
  const practiceBetween = (first: string, last: string) =>
    supabase.from("practice_logs").select("student_id, practiced_on, minutes, instrument").gte("practiced_on", first).lte("practiced_on", last);

  const [students, lessons, upcoming, practiceBefore, practiceSince, forms, instructors, assignments, edits] = await Promise.all([
    supabase.from("profiles").select("id, full_name, email, instruments").eq("role", "student").eq("active", true).order("full_name"),
    supabase
      .from("lessons")
      .select("id, student_id, starts_at, instrument, instructor, location, status")
      .gte("starts_at", `${from}T00:00:00Z`)
      .lt("starts_at", `${daysAgoInGhana(-7)}T00:00:00Z`)
      .order("starts_at"),
    supabase.from("lessons").select("student_id").eq("status", "scheduled").gte("starts_at", now.toISOString()).order("starts_at"),
    practiceBetween(from, daysAgoInGhana(14)),
    practiceBetween(daysAgoInGhana(13), daysAgoInGhana(0)),
    getSubmissions(supabase, { status: "new", limit: 50 }),
    listTeachers(supabase),
    supabase.from("student_instructors").select("student_id, instrument"),
    supabase.from("instructor_edits").select("instructor").is("declined", null),
  ]);

  const data = buildControl({
    name: profile.full_name || "admin",
    now,
    students: (students.data ?? []) as Profile[],
    lessons: (lessons.data ?? []) as LessonRecord[],
    practice: [...(practiceBefore.data ?? []), ...(practiceSince.data ?? [])] as PracticeLog[],
    booked: new Set((upcoming.data ?? []).map((l) => l.student_id as string)),
    taught: assignments.data && new Set(assignments.data.map((a) => `${a.student_id}|${a.instrument}`)),
    edits: (edits.data ?? []).map((e) => e.instructor as string),
    submissions: forms.submissions,
    formsError: !forms.error
      ? null
      : forms.error === "not-set-up"
        ? "Website forms aren't connected yet. Run supabase/forms.sql once in Supabase to see registrations and bookings here."
        : `Website forms couldn't be loaded: ${forms.error}`,
    instructorName: (slug) => instructors.find((i) => i.slug === slug)?.shortName ?? "",
  });

  return <ControlRoom data={data} mark={setLessonStatus} handle={setSubmissionStatus} />;
}
