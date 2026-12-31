"use client";

import { useCallback, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import type { Instructor } from "@/lib/instructors";
import { cn } from "@/lib/utils";
import Face from "./Face";
import InstructorProfile from "./InstructorProfile";

/**
 * The overlapping instructor faces in the opening. Pointing at one lifts it
 * and nudges its neighbours aside; choosing one grows it into a full profile.
 */

/** How far neighbours move aside, by distance from the lifted face. */
const ASIDE = [0, 20, 25, 27];
const SIZE = [1.6, 1.14, 1.03];

function pose(i: number, lifted: number | null): CSSProperties {
  if (lifted === null) return {};
  const away = Math.abs(i - lifted);
  const x = Math.sign(i - lifted) * ASIDE[Math.min(away, ASIDE.length - 1)];
  return { transform: `translate3d(${x}px, ${away === 0 ? -8 : 0}px, 0) scale(${SIZE[away] ?? 1})` };
}

export default function InstructorFaces({ instructors, onOpenChange }: { instructors: Instructor[]; onOpenChange?: (open: boolean) => void }) {
  const [lifted, setLifted] = useState<number | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  /** The face that has left the row to become the open portrait. */
  const [taken, setTaken] = useState<number | null>(null);
  const row = useRef<HTMLUListElement>(null);

  const faceAt = useCallback((i: number) => row.current?.querySelectorAll<HTMLElement>("[data-face]")[i] ?? null, []);

  const choose = (e: MouseEvent, i: number) => {
    // Leave "open in a new tab" to the browser.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    setOpen(i);
    onOpenChange?.(true);
  };

  const named = lifted === null ? null : instructors[lifted];

  return (
    <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-11">
      <ul ref={row} className="flex" onPointerLeave={() => setLifted(null)}>
        {instructors.map((inst, i) => (
          <li
            key={inst.slug}
            className={cn("face-in relative -mr-3 h-12 w-12 last:mr-0", lifted === i && "z-10")}
            style={{ "--i": i } as CSSProperties}
          >
            {/* The link itself stays put, so the face never slips out from under the pointer. */}
            <a
              href={`/instructors/${inst.slug}`}
              aria-label={`${inst.name}, ${inst.instrument}`}
              onClick={(e) => choose(e, i)}
              onPointerEnter={(e) => e.pointerType !== "touch" && setLifted(i)}
              onFocus={(e) => e.currentTarget.matches(":focus-visible") && setLifted(i)}
              onBlur={() => setLifted(null)}
              className="group block h-full w-full rounded-full outline-none"
            >
              <span
                data-face
                style={{ ...pose(i, lifted), visibility: taken === i ? "hidden" : undefined }}
                className={cn(
                  "face-spring relative block h-full w-full origin-bottom rounded-full ring-2 ring-background group-focus-visible:ring-brass",
                  lifted === i && "ring-brass",
                )}
              >
                <Face image={inst.image} />
              </span>
            </a>
          </li>
        ))}
      </ul>

      <div aria-hidden className="relative h-11 flex-1 text-sm leading-snug sm:text-base">
        <p key={named?.slug ?? "all"} className="face-name absolute inset-x-0 top-0">
          <span className="block font-semibold text-foreground">{named?.name ?? "Meet the instructors"}</span>
          <span className="block text-foreground/75">{named?.instrument ?? "Choose a face to open their profile"}</span>
        </p>
      </div>

      {open !== null && (
        <InstructorProfile
          instructors={instructors}
          first={open}
          faceAt={faceAt}
          onTake={setTaken}
          onClosing={() => onOpenChange?.(false)}
          onClosed={() => {
            setTaken(null);
            setOpen(null);
          }}
        />
      )}
    </div>
  );
}
