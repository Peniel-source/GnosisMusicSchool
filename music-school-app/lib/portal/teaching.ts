import type { SupabaseClient } from "@supabase/supabase-js";
import { daysAgoInGhana } from "./format";
import { listAssignments } from "./people";
import { milestoneKey, roadmapLabel, summarise } from "./progress";
import { createServiceSupabase } from "./supabase-server";
import type { MilestoneProgress, PracticeLog, Profile } from "./types";

/** One of an instructor's students, with how they are getting on. */
export interface Pupil {
  id: string;
  name: string;
  /** Only the instruments this instructor teaches them. */
  instruments: { slug: string; label: string; done: number; total: number; percent: number; phase: string; next: string | null }[];
  /** Minutes practised on each of the last 28 days, oldest first. */
  days: number[];
  week: number;
  /** No practice logged in two weeks. New students get two weeks' grace. */
  quiet: boolean;
  nextLesson: string | null;
}

const byStudent = <T extends { student_id: string }>(rows: T[], id: string) => rows.filter((r) => r.student_id === id);

/** An instructor's active students, by name. */
export async function getPupils(supabase: SupabaseClient, slug: string): Promise<Pupil[]> {
  const assignments = await listAssignments(supabase, { instructor: slug });
  const ids = [...new Set(assignments.map((a) => a.student_id))];
  if (!ids.length) return [];
  const [people, progress, practice, lessons] = await Promise.all([
    supabase.from("profiles").select("id, full_name, email, created_at").in("id", ids).eq("active", true).order("full_name"),
    supabase.from("milestone_progress").select("student_id, instrument, milestone_key").in("student_id", ids),
    supabase.from("practice_logs").select("student_id, practiced_on, minutes").in("student_id", ids).gte("practiced_on", daysAgoInGhana(27)),
    supabase.from("lessons").select("student_id, starts_at").eq("instructor", slug).eq("status", "scheduled").gte("starts_at", new Date().toISOString()).order("starts_at"),
  ]);
  const dates = Array.from({ length: 28 }, (_, i) => daysAgoInGhana(27 - i));
  const fortnightAgo = daysAgoInGhana(14);

  return ((people.data ?? []) as Profile[]).map((p) => {
    const logs = byStudent((practice.data ?? []) as PracticeLog[], p.id);
    const days = dates.map((d) => logs.filter((l) => l.practiced_on === d).reduce((n, l) => n + l.minutes, 0));
    const done = byStudent((progress.data ?? []) as MilestoneProgress[], p.id);
    return {
      id: p.id,
      name: p.full_name || p.email,
      instruments: byStudent(assignments, p.id).map(({ instrument }) => {
        const keys = new Set(done.filter((m) => m.instrument === instrument).map((m) => m.milestone_key));
        const s = summarise(instrument, keys);
        const next = s?.roadmap.phases.flatMap((phase) => phase.milestones.map((m) => ({ title: m.title, key: milestoneKey(phase.number, m.title) }))).find((m) => !keys.has(m.key));
        return { slug: instrument, label: roadmapLabel(instrument), done: s?.done ?? 0, total: s?.total ?? 0, percent: s?.percent ?? 0, phase: s?.currentPhase.name ?? "", next: next?.title ?? null };
      }),
      days,
      week: days.slice(-7).reduce((a, b) => a + b, 0),
      quiet: p.created_at.slice(0, 10) < fortnightAgo && !days.slice(-14).some(Boolean),
      nextLesson: (lessons.data ?? []).find((l) => l.student_id === p.id)?.starts_at ?? null,
    };
  });
}

/**
 * Fills in names on an instructor's own lessons with students they don't
 * otherwise teach, such as when standing in. Pass only lessons that are theirs.
 */
export async function withNames<T extends { student_id: string; student?: { full_name: string } | null }>(lessons: T[]): Promise<T[]> {
  const missing = [...new Set(lessons.filter((l) => !l.student).map((l) => l.student_id))];
  const service = missing.length ? createServiceSupabase() : null;
  if (!service) return lessons;
  const { data } = await service.from("profiles").select("id, full_name").in("id", missing);
  return lessons.map((l) => (l.student ? l : { ...l, student: data?.find((p) => p.id === l.student_id) ?? null }));
}

/** An instructor's students as choices for the booking form. */
export const lessonChoices = (pupils: Pupil[]) => pupils.flatMap((p) => p.instruments.map((i) => ({ value: `${p.id}|${i.slug}`, label: `${p.name}, ${i.label}` })));
