"use client";

import { cn } from "@/lib/utils";

/** Where each answer lands on the stave (steps up from the bottom line) and the note it plays. */
export const TUNE = [
  { step: 2, midi: 67 },
  { step: 4, midi: 71 },
  { step: 3, midi: 69 },
  { step: 5, midi: 72 },
  { step: 6, midi: 74 },
  { step: 8, midi: 77 },
];

/** The form's progress, written as a tune: one note per answered question. */
export default function StaveProgress({
  labels,
  at,
  onGo,
}: {
  labels: string[];
  at: number;
  /** Called for questions already answered. */
  onGo: (step: number) => void;
}) {
  return (
    <ol aria-label="Your progress" className="relative flex h-24 items-stretch">
      <span aria-hidden className="absolute inset-x-0 top-1/2 h-12 -translate-y-1/2 bg-[repeating-linear-gradient(to_bottom,color-mix(in_srgb,var(--foreground)_34%,transparent)_0_1px,transparent_1px_11.75px)]" />
      {labels.map((label, i) => {
        const done = i < at;
        const { step } = TUNE[i % TUNE.length];
        return (
          <li key={label} aria-current={i === at ? "step" : undefined} className="relative flex-1">
            <button
              type="button"
              disabled={!done}
              onClick={() => onGo(i)}
              className="absolute inset-0 rounded-lg focus-visible:outline-2 focus-visible:outline-primary"
              aria-label={done ? `${label}, answered. Go back to change it.` : label}
            >
              <span
                className={cn(
                  "absolute left-1/2 -ml-2 h-3 w-4 transition-[transform,opacity] duration-700 ease-[cubic-bezier(0.34,1.56,0.64,1)]",
                  i <= at ? "opacity-100" : "translate-y-10 opacity-0"
                )}
                style={{ bottom: `${18 + step * 6}px` }}
              >
                <span className={cn("absolute inset-0 -rotate-[20deg] rounded-[50%] border-2", done ? "border-primary bg-primary" : "border-brass", i === at && "animate-pulse")} />
                <span className={cn("absolute right-0 bottom-1.5 h-8 w-0.5", done ? "bg-primary" : "bg-brass")} />
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
