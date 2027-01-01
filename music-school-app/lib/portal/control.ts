import type { LessonStatus, Profile } from "./types";
import { addStudentHref, FORM_LABELS, submissionSummary, type Submission } from "./forms";
import { formatDate, formatDateTime } from "./format";
import { roadmapLabel } from "./progress";

/** Everything the admin control room shows, ready to draw. Times are Ghana time, which is UTC. */
export interface ControlData {
  name: string;
  now: string;
  /** Yesterday to five days ahead. */
  days: { date: string; label: string }[];
  lessons: ControlLesson[];
  /** Past lessons nobody has marked yet, newest first. */
  unmarked: ControlLesson[];
  forms: { id: string; kind: string; summary: string; when: string; addHref: string | null }[];
  formsError: string | null;
  quiet: { id: string; name: string }[];
  unbooked: { id: string; name: string }[];
  /** Students with an instrument nobody teaches them yet. */
  unassigned: { id: string; name: string }[];
  /** Instructors who suggested a change to their public profile. */
  edits: { slug: string; name: string }[];
  students: { id: string; name: string; detail: string }[];
  attendance: { attended: number; absent: number };
  practised: number;
  channels: { slug: string; label: string; students: number; minutes: number; lessons: number }[];
  practice: { date: string; label: string; minutes: number; students: number }[];
}

export interface ControlLesson {
  id: string;
  date: string;
  /** Minutes after midnight. */
  start: number;
  when: string;
  student: string;
  studentId: string;
  instrument: string;
  instructor: string;
  location: string;
  status: LessonStatus;
}

export interface LessonRecord {
  id: string;
  student_id: string;
  starts_at: string;
  instrument: string;
  instructor: string;
  location: string;
  status: LessonStatus;
}

const DAY = 86400000;
const day = (now: Date, n: number) => new Date(now.getTime() + n * DAY).toISOString().slice(0, 10);

export function buildControl({
  name,
  now,
  students,
  lessons,
  practice,
  booked,
  taught,
  edits,
  submissions,
  formsError,
  instructorName,
}: {
  name: string;
  now: Date;
  students: Pick<Profile, "id" | "full_name" | "email" | "instruments">[];
  /** From 28 days ago to a week ahead. */
  lessons: LessonRecord[];
  /** The last 28 days. */
  practice: { student_id: string; practiced_on: string; minutes: number; instrument: string }[];
  /** Students with a lesson still to come. */
  booked: Set<string>;
  /** "student|instrument" for everything someone teaches. null when that isn't set up. */
  taught: Set<string> | null;
  edits: string[];
  submissions: Submission[];
  formsError: string | null;
  instructorName: (slug: string) => string;
}): ControlData {
  const called = (s: { full_name: string; email: string }) => s.full_name || s.email || "Unnamed student";
  const names = new Map(students.map((s) => [s.id, called(s)]));
  const iso = now.toISOString();
  const weekAgo = day(now, -6);
  const fortnight = day(now, -13);

  const shown = lessons
    .filter((l) => l.status !== "cancelled")
    .map((l): ControlLesson => {
      const at = new Date(l.starts_at);
      return {
        id: l.id,
        date: at.toISOString().slice(0, 10),
        start: at.getUTCHours() * 60 + at.getUTCMinutes(),
        when: formatDateTime(l.starts_at),
        student: names.get(l.student_id) ?? "Former student",
        studentId: l.student_id,
        instrument: l.instrument ? roadmapLabel(l.instrument) : "",
        instructor: instructorName(l.instructor) || "No instructor set",
        location: l.location,
        status: l.status,
      };
    })
    .sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start);
  const days = [-1, 0, 1, 2, 3, 4, 5].map((n) => {
    const date = day(now, n);
    return { date, label: n === -1 ? "Yesterday" : n === 0 ? "Today" : n === 1 ? "Tomorrow" : new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", timeZone: "UTC" }) };
  });

  const week = practice.filter((p) => p.practiced_on >= weekAgo);
  const recent = new Set(practice.filter((p) => p.practiced_on >= fortnight).map((p) => p.student_id));
  const known = new Set(students.map((s) => s.id));
  const short = (s: (typeof students)[number]) => ({ id: s.id, name: called(s) });
  const slugs = [...new Set(students.flatMap((s) => s.instruments))];

  return {
    name,
    now: iso,
    days,
    lessons: shown.filter((l) => l.date >= days[0].date && l.date <= days[6].date),
    unmarked: shown.filter((l) => l.status === "scheduled" && (l.date < day(now, 0) || (l.date === day(now, 0) && l.start < now.getUTCHours() * 60 + now.getUTCMinutes()))).reverse(),
    forms: submissions.map((s) => ({
      id: s.id,
      kind: FORM_LABELS[s.form_name] ?? s.form_name,
      summary: submissionSummary(s).replaceAll(" · ", ", "),
      when: formatDate(s.created_at),
      addHref: s.form_name === "registration" || s.form_name === "trial-booking" ? addStudentHref(s) : null,
    })),
    formsError,
    quiet: students.filter((s) => !recent.has(s.id)).map(short),
    unbooked: students.filter((s) => !booked.has(s.id)).map(short),
    unassigned: taught ? students.filter((s) => s.instruments.some((i) => !taught.has(`${s.id}|${i}`))).map(short) : [],
    edits: edits.map((slug) => ({ slug, name: instructorName(slug) || slug })),
    students: students.map((s) => ({ ...short(s), detail: s.instruments.map(roadmapLabel).join(", ") })),
    attendance: {
      attended: lessons.filter((l) => l.status === "attended").length,
      absent: lessons.filter((l) => l.status === "absent").length,
    },
    practised: new Set(week.map((p) => p.student_id).filter((id) => known.has(id))).size,
    channels: slugs
      .map((slug) => {
        const learners = students.filter((s) => s.instruments.includes(slug));
        return {
          slug,
          label: roadmapLabel(slug),
          students: learners.length,
          minutes: week.filter((p) => p.instrument === slug).reduce((n, p) => n + p.minutes, 0),
          lessons: lessons.filter((l) => l.instrument === slug && l.status !== "cancelled" && l.starts_at.slice(0, 10) >= day(now, 0) && l.starts_at.slice(0, 10) <= day(now, 6)).length,
        };
      })
      .sort((a, b) => b.students - a.students || a.label.localeCompare(b.label)),
    practice: Array.from({ length: 28 }, (_, i) => {
      const date = day(now, i - 27);
      const logs = practice.filter((p) => p.practiced_on === date);
      return { date, label: formatDate(date), minutes: logs.reduce((n, p) => n + p.minutes, 0), students: new Set(logs.map((p) => p.student_id)).size };
    }),
  };
}
