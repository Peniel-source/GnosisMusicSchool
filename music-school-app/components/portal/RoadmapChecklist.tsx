"use client";

import { useOptimistic, useTransition, useState } from "react";
import { Check } from "lucide-react";
import type { InstrumentRoadmap } from "@/lib/roadmap";
import { milestoneKey } from "@/lib/portal/progress";
import { playNote } from "@/lib/sound";
import { ProgressBar } from "./ui";

type Toggle = (instrument: string, key: string, done: boolean) => Promise<{ error: string | null }>;

/** One instrument's roadmap with a tick box per milestone. Used by students and admins. */
export default function RoadmapChecklist({
  slug,
  roadmap,
  done,
  currentPhase,
  onToggle,
  readOnly = false,
  taughtBy,
}: {
  slug: string;
  roadmap: InstrumentRoadmap;
  done: string[];
  currentPhase: number;
  onToggle: Toggle;
  readOnly?: boolean;
  /** The instructor's name, for the student. */
  taughtBy?: string;
}) {
  const [, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [optimistic, setOptimistic] = useOptimistic(new Set(done), (state: Set<string>, change: { key: string; done: boolean }) => {
    const next = new Set(state);
    if (change.done) next.add(change.key);
    else next.delete(change.key);
    return next;
  });

  const total = roadmap.phases.reduce((n, p) => n + p.milestones.length, 0);
  const percent = total ? Math.round((optimistic.size / total) * 100) : 0;

  function toggle(key: string) {
    const nextDone = !optimistic.has(key);
    setError("");
    playNote(nextDone ? 60 + ((optimistic.size * 2) % 24) : 55);
    startTransition(async () => {
      setOptimistic({ key, done: nextDone });
      const res = await onToggle(slug, key, nextDone);
      if (res.error) setError(res.error);
    });
  }

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-3 mb-3">
        <div>
          <h2 className="text-3xl font-semibold tracking-tight text-foreground">{roadmap.instrument}</h2>
          <p className="text-sm text-muted-foreground">{taughtBy ? `With ${taughtBy}` : roadmap.tagline}</p>
        </div>
        <p className="text-sm font-semibold text-primary">
          {optimistic.size} of {total}, {percent}%
        </p>
      </div>
      <ProgressBar percent={percent} />
      {error && <p className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p>}

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {roadmap.phases.map((phase) => (
          <div
            key={phase.number}
            className={`rounded-2xl border p-5 ${phase.number === currentPhase ? "border-primary/50 bg-primary/5" : "border-border bg-surface"}`}
          >
            <div className="flex items-baseline justify-between gap-2 mb-3">
              <p className="font-semibold text-foreground">
                Phase {phase.number}: {phase.name}
              </p>
              <p className="text-xs text-muted-foreground">
                {phase.level}, {phase.duration}
              </p>
            </div>
            <ul className="space-y-2">
              {phase.milestones.map((m) => {
                const key = milestoneKey(phase.number, m.title);
                const isDone = optimistic.has(key);
                return (
                  <li key={key}>
                    <button
                      type="button"
                      disabled={readOnly}
                      onClick={() => toggle(key)}
                      className="group flex w-full items-start gap-3 rounded-xl px-2 py-2 text-left enabled:hover:bg-muted/60 transition-colors"
                      aria-pressed={isDone}
                    >
                      <span
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                          isDone ? "border-primary bg-primary text-primary-foreground" : "border-border group-hover:border-primary/50"
                        }`}
                      >
                        {isDone && <Check className="tick-in h-3.5 w-3.5" />}
                      </span>
                      <span>
                        <span className={`block text-sm font-medium ${isDone ? "text-muted-foreground line-through" : "text-foreground"}`}>{m.title}</span>
                        <span className="block text-xs text-muted-foreground">{m.skills.join(", ")}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
