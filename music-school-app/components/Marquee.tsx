"use client";

import { useRef } from "react";
import { usePauseOffscreen } from "@/lib/hooks/use-pause-offscreen";

const words = ["Piano", "Lead Guitar", "Bass", "Drums", "Saxophone", "Voice", "Gospel", "Highlife", "Afrobeats", "Jazz", "Classical"];

/** Endless band of instruments and styles; pauses for reduced-motion users. */
export default function Marquee() {
  const ref = useRef<HTMLDivElement>(null);
  usePauseOffscreen(ref);
  const row = (hidden: boolean) => (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {words.map((w, i) => (
        <li key={w} className="flex items-center">
          <span
            className={
              i % 2
                ? "px-6 font-heading text-3xl font-bold italic text-transparent [-webkit-text-stroke:1.2px_var(--foreground)] sm:text-5xl"
                : "px-6 font-heading text-3xl font-bold text-foreground sm:text-5xl"
            }
          >
            {w}
          </span>
          <span className="text-2xl text-primary">✦</span>
        </li>
      ))}
    </ul>
  );
  return (
    <div ref={ref} className="relative overflow-hidden border-y border-border bg-surface py-6 sm:py-8">
      <div className="marquee-track flex w-max">
        {row(false)}
        {row(true)}
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-surface to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-surface to-transparent" />
    </div>
  );
}
