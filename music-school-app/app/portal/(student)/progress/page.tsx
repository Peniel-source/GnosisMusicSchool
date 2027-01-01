import { requireStudent } from "@/lib/portal/auth";
import { slugToRoadmap } from "@/lib/roadmap";
import { summarise } from "@/lib/portal/progress";
import { Card, Empty } from "@/components/portal/ui";
import RoadmapChecklist from "@/components/portal/RoadmapChecklist";
import { listAssignments, listTeachers } from "@/lib/portal/people";
import { getSettings } from "@/lib/settings-server";
import type { MilestoneProgress } from "@/lib/portal/types";
import { toggleMilestone } from "../actions";

export default async function ProgressPage() {
  const { supabase, profile } = await requireStudent();
  const [{ data }, assignments, teachers, settings] = await Promise.all([
    supabase.from("milestone_progress").select("*").eq("student_id", profile.id),
    listAssignments(supabase, { student: profile.id }),
    listTeachers(supabase),
    getSettings(),
  ]);
  const progress = (data ?? []) as MilestoneProgress[];

  const roadmaps = profile.instruments.filter((slug) => slugToRoadmap(slug));
  if (roadmaps.length === 0) {
    return (
      <Card>
        <Empty>Your instrument hasn&apos;t been set yet. The school will add it for you.</Empty>
      </Card>
    );
  }

  return (
    <div className="space-y-10">
      <p className="text-sm text-muted-foreground max-w-2xl">
        {settings.switches.studentsCanTick ? "Tick a milestone when you and your instructor agree you've got it. Your instructor can see your progress too." : "Your instructor ticks each milestone with you once you've got it."}
      </p>
      {roadmaps.map((slug) => {
        const done = progress.filter((p) => p.instrument === slug).map((p) => p.milestone_key);
        const summary = summarise(slug, new Set(done))!;
        return (
          <RoadmapChecklist
            key={slug}
            slug={slug}
            roadmap={summary.roadmap}
            done={done}
            currentPhase={summary.currentPhase.number}
            onToggle={toggleMilestone}
            readOnly={!settings.switches.studentsCanTick}
            taughtBy={teachers.find((t) => t.slug === assignments.find((a) => a.instrument === slug)?.instructor)?.name}
          />
        );
      })}
    </div>
  );
}
