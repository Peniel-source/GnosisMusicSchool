import { slugToRoadmap } from "@/lib/roadmap";
import { buildControl, type LessonRecord } from "./control";
import type { Submission } from "./forms";
import { daysAgoInGhana } from "./format";
import { milestoneKey } from "./progress";
import { buildStudio } from "./studio";

/** Made-up people and numbers for the /preview pages. Never shown to real students. */

const at = (days: number, hour: number) => `${daysAgoInGhana(-days)}T${String(hour).padStart(2, "0")}:00:00.000Z`;

export function sampleStudio() {
  const id = "sample";
  const done = (slug: string, count: number) =>
    slugToRoadmap(slug)!.phases.flatMap((p) => p.milestones.map((m) => milestoneKey(p.number, m.title))).slice(0, count)
      .map((milestone_key) => ({ student_id: id, instrument: slug, milestone_key, completed_at: at(-3, 10) }));
  const days = [6, 5, 4, 3, 2, 1, 0].map(daysAgoInGhana);
  return buildStudio({
    profile: { id, email: "", full_name: "Ama Mensah", phone: "", role: "student", instruments: ["piano", "drums"].filter((s) => slugToRoadmap(s)), teaches_as: null, active: true, created_at: at(-40, 9) },
    days,
    progress: [...done("piano", 5), ...done("drums", 2)],
    practice: [25, 0, 40, 15, 0, 35, 20].flatMap((minutes, i) => (minutes ? [{ id: String(i), student_id: id, practiced_on: days[i], minutes, instrument: "piano", notes: "", created_at: at(0, 9) }] : [])),
    lessons: [[2, 10, "piano"], [3, 14, "drums"], [9, 10, "piano"]].map(([d, h, instrument], i) => ({
      id: String(i), student_id: id, starts_at: at(d as number, h as number), instrument: instrument as string, instructor: "sample", location: "Studio" as const, status: "scheduled" as const, notes: "", created_at: at(0, 9),
    })),
    announcements: [
      { id: "1", title: "Rehearsal for Children in Worship", body: "All Special Class students meet at the studio at 2pm on Saturday.", created_at: at(-1, 9) },
      { id: "2", title: "New practice room hours", body: "The studio opens at 9am on weekdays.", created_at: at(-6, 9) },
    ],
    instructorName: () => "Sample Instructor",
  });
}

export function sampleControl() {
  const learning = [["Ama Mensah", "piano", "drums"], ["Kofi Boateng", "drums"], ["Efua Asante", "voicing"], ["Yaw Owusu", "bass-guitar"], ["Akosua Darko", "piano"], ["Kwame Addo", "saxophone"], ["Abena Sarpong", "lead-guitar"], ["Nana Osei", "piano"], ["Esi Quaye", "voicing", "piano"], ["Kojo Appiah", "lead-guitar"]];
  const students = learning.map(([full_name, ...instruments], i) => ({ id: `s${i}`, full_name, email: "", instruments: instruments.filter((s) => slugToRoadmap(s)) }));
  const teacher = ["Sample A", "Sample B", "Sample C", "Sample D"];
  const now = new Date();
  const lessons: LessonRecord[] = [];
  for (let d = -20; d <= 6; d++) {
    for (let n = 0; n < 2 + ((d + 40) % 3) * 2; n++) {
      const who = (d + 40 + n * 3) % students.length;
      const starts_at = at(d, 9 + ((n * 2 + (d & 1)) % 10));
      const past = new Date(starts_at) < now;
      lessons.push({ id: `l${d}-${n}`, student_id: `s${who}`, starts_at, instrument: students[who].instruments[0] ?? "", instructor: String(n % 4), location: "Studio", status: !past || (d > -3 && n % 3 === 0) ? "scheduled" : (d + n) % 7 === 0 ? "absent" : "attended" });
    }
  }
  const practice = Array.from({ length: 28 }, (_, d) =>
    students.slice(0, 8).filter((_, i) => (d * 5 + i * 3) % 7 < 3).map((s, i) => ({ student_id: s.id, practiced_on: daysAgoInGhana(d), minutes: 15 + ((d * 7 + i * 11) % 6) * 8, instrument: s.instruments[0] ?? "" }))
  ).flat();
  const form = (id: string, form_name: string, data: Record<string, string>): Submission => ({ id, form_name, status: "new", created_at: at(-1, 9), data });
  return buildControl({
    name: "Sample Admin",
    now,
    students,
    lessons,
    practice,
    booked: new Set(lessons.filter((l) => new Date(l.starts_at) > now).map((l) => l.student_id)),
    taught: null,
    edits: [],
    submissions: [
      form("f1", "registration", { firstName: "Adwoa", lastName: "Frimpong", instrument: "Piano", phone: "000 000 0000" }),
      form("f2", "trial-booking", { name: "Kwesi Arthur-Mills", instrument: "Drums", phone: "000 000 0000" }),
      form("f3", "contact", { name: "Mansa Tetteh", phone: "000 000 0000" }),
    ],
    formsError: null,
    instructorName: (slug) => teacher[Number(slug)] ?? "",
  });
}
