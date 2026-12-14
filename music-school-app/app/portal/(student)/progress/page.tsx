import { requireStudent } from "@/lib/portal/auth";
import { slugToRoadmap } from "@/lib/roadmap";
import { summarise } from "@/lib/portal/progress";
import { Card, Empty } from "@/components/portal/ui";
import RoadmapChecklist from "@/components/portal/RoadmapChecklist";
import type { MilestoneProgress } from "@/lib/portal/types";
import { toggleMilestone } from "../actions";

export default async function ProgressPage() {
  const { supabase, profile } = await requireStudent();
  const { data } = await supabase.from("milestone_progress").select("*").eq("student_id", profile.id);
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
        Tick a milestone when you and your instructor agree you&apos;ve got it. Your instructor can see your progress too.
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
          />
        );
      })}
    </div>
  );
}
