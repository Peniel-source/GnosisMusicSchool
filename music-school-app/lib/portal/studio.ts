import type { Announcement, Lesson, MilestoneProgress, PracticeLog, Profile } from "./types";
import { milestoneKey, roadmapLabel, summarise } from "./progress";
import { formatDateTime } from "./format";

/** Everything the student studio shows, ready to draw. */
export interface StudioData {
  firstName: string;
  instruments: {
    slug: string;
    label: string;
    done: number;
    total: number;
    phase: string;
    next: string | null;
    phases: { number: number; name: string; milestones: { title: string; done: boolean }[] }[];
  }[];
  /** The last seven days, oldest first. */
  week: { date: string; day: string; minutes: number }[];
  lessons: { id: string; when: string; startsAt: string; detail: string }[];
  announcements: Announcement[];
}

export function buildStudio({
  profile,
  progress,
  practice,
  lessons,
  announcements,
  days,
  instructorName,
}: {
  profile: Profile;
  progress: MilestoneProgress[];
  practice: PracticeLog[];
  lessons: Lesson[];
  announcements: Announcement[];
  /** Seven dates as "YYYY-MM-DD", oldest first. */
  days: string[];
  instructorName: (slug: string) => string;
}): StudioData {
  return {
    firstName: profile.full_name.split(" ")[0] || "there",
    instruments: profile.instruments.flatMap((slug) => {
      const done = new Set(progress.filter((p) => p.instrument === slug).map((p) => p.milestone_key));
      const s = summarise(slug, done);
      if (!s) return [];
      const phases = s.roadmap.phases.map((p) => ({
        number: p.number,
        name: p.name,
        milestones: p.milestones.map((m) => ({ title: m.title, done: done.has(milestoneKey(p.number, m.title)) })),
      }));
      return [{
        slug,
        label: s.roadmap.instrument,
        done: s.done,
        total: s.total,
        phase: s.currentPhase.name,
        next: phases.flatMap((p) => p.milestones).find((m) => !m.done)?.title ?? null,
        phases,
      }];
    }),
    week: days.map((date) => ({
      date,
      day: new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" }),
      minutes: practice.filter((p) => p.practiced_on === date).reduce((n, p) => n + p.minutes, 0),
    })),
    lessons: lessons.map((l) => ({
      id: l.id,
      when: formatDateTime(l.starts_at),
      startsAt: l.starts_at,
      detail: [l.instrument && roadmapLabel(l.instrument), instructorName(l.instructor), l.location].filter(Boolean).join(", "),
    })),
    announcements,
  };
}
