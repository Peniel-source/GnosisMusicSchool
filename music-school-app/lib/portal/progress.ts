import { allRoadmapSlugs, slugToRoadmap, type InstrumentRoadmap } from "@/lib/roadmap";

export function milestoneKey(phaseNumber: number, title: string) {
  return `${phaseNumber}:${title}`;
}

export const roadmapOptions = allRoadmapSlugs().map((slug) => ({
  slug,
  label: slugToRoadmap(slug)!.instrument,
}));

export function roadmapLabel(slug: string) {
  return slugToRoadmap(slug)?.instrument ?? slug;
}

export function totalMilestones(roadmap: InstrumentRoadmap) {
  return roadmap.phases.reduce((n, p) => n + p.milestones.length, 0);
}

/** Progress for one instrument: done count, total, percent and current phase. */
export function summarise(slug: string, done: Set<string>) {
  const roadmap = slugToRoadmap(slug);
  if (!roadmap) return null;
  const total = totalMilestones(roadmap);
  let count = 0;
  let currentPhase = roadmap.phases[roadmap.phases.length - 1];
  let foundCurrent = false;
  for (const phase of roadmap.phases) {
    const phaseDone = phase.milestones.filter((m) => done.has(milestoneKey(phase.number, m.title))).length;
    count += phaseDone;
    if (!foundCurrent && phaseDone < phase.milestones.length) {
      currentPhase = phase;
      foundCurrent = true;
    }
  }
  return {
    slug,
    roadmap,
    done: count,
    total,
    percent: total ? Math.round((count / total) * 100) : 0,
    currentPhase,
  };
}
