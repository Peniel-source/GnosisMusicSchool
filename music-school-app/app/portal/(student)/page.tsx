import { requireStudent } from "@/lib/portal/auth";
import { daysAgoInGhana } from "@/lib/portal/format";
import { buildStudio } from "@/lib/portal/studio";
import { getInstructors } from "@/lib/instructors-server";
import Studio from "@/components/studio/Studio";
import type { Announcement, Lesson, MilestoneProgress, PracticeLog } from "@/lib/portal/types";
import { addPracticeLog, markStudioSeen } from "./actions";

export default async function StudentHome() {
  const { supabase, profile, studioSeen } = await requireStudent();
  const days = [6, 5, 4, 3, 2, 1, 0].map(daysAgoInGhana);

  const [progress, lessons, practice, announcements, instructors] = await Promise.all([
    supabase.from("milestone_progress").select("*").eq("student_id", profile.id),
    supabase
      .from("lessons")
      .select("*")
      .eq("student_id", profile.id)
      .eq("status", "scheduled")
      .gte("starts_at", new Date().toISOString())
      .order("starts_at")
      .limit(3),
    supabase.from("practice_logs").select("*").eq("student_id", profile.id).gte("practiced_on", days[0]),
    supabase.from("announcements").select("*").order("created_at", { ascending: false }).limit(3),
    getInstructors(),
  ]);

  const data = buildStudio({
    profile,
    days,
    progress: (progress.data ?? []) as MilestoneProgress[],
    lessons: (lessons.data ?? []) as Lesson[],
    practice: (practice.data ?? []) as PracticeLog[],
    announcements: (announcements.data ?? []) as Announcement[],
    instructorName: (slug) => instructors.find((i) => i.slug === slug)?.shortName ?? "",
  });

  return <Studio data={data} firstVisit={!studioSeen} save={addPracticeLog} onSeen={markStudioSeen} />;
}
