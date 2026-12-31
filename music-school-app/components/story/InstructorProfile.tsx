"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { BookableInstrument, Instructor } from "@/lib/instructors";
import { cn } from "@/lib/utils";
import { instrumentArt, LINE } from "../instrument-art";
import Face, { faceSpot } from "./Face";

/**
 * A full-screen profile. The chosen face leaves the row and grows into the
 * portrait while the instrument they teach draws itself behind their name.
 * Closing sends the portrait back to its place in the row.
 */

const drawingOf: Record<BookableInstrument, string> = {
  Piano: "Piano",
  Vocals: "Voicing",
  Guitar: "Lead Guitar",
  "Bass Guitar": "Bass Guitar",
  Drums: "Drums",
  Saxophone: "Saxophone",
};

const OUT = "cubic-bezier(0.22, 1, 0.36, 1)";
const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Reach from a point to the furthest corner of a box. */
const reach = (x: number, y: number, w: number, h: number) => Math.hypot(Math.max(x, w - x), Math.max(y, h - y));

/** Keyframes that take the portrait from exactly covering `face` to its own place. */
function flight(portrait: HTMLElement, face: HTMLElement, inst: Instructor): Keyframe[] {
  const to = portrait.getBoundingClientRect();
  const from = face.getBoundingClientRect();
  const photo = face.querySelector("img");
  const nw = photo?.naturalWidth || 4, nh = photo?.naturalHeight || 3;
  const spot = faceSpot(inst.image);

  // Where object-fit: cover puts the face inside the portrait.
  const [px = 50, py = 50] = (inst.objectPosition ?? "50% 50%").split(" ").map(parseFloat);
  const fit = Math.max(to.width / nw, to.height / nh);
  const x = ((to.width - nw * fit) * px) / 100 + spot.x * nw * fit;
  const y = ((to.height - nh * fit) * py) / 100 + spot.y * nh * fit;
  const r = spot.r * nh * fit;

  const scale = from.width / 2 / r;
  const dx = from.left + from.width / 2 - to.left - x * scale;
  const dy = from.top + from.height / 2 - to.top - y * scale;
  return [
    { transform: `translate(${dx}px, ${dy}px) scale(${scale})`, clipPath: `circle(${r}px at ${x}px ${y}px)` },
    { transform: "translate(0px, 0px) scale(1)", clipPath: `circle(${reach(x, y, to.width, to.height)}px at ${x}px ${y}px)` },
  ];
}

function sheetFrames(face: HTMLElement): Keyframe[] {
  const b = face.getBoundingClientRect();
  const x = b.left + b.width / 2, y = b.top + b.height / 2;
  return [
    { clipPath: `circle(0px at ${x}px ${y}px)` },
    { clipPath: `circle(${reach(x, y, window.innerWidth, window.innerHeight)}px at ${x}px ${y}px)` },
  ];
}

function Portrait({ inst }: { inst: Instructor }) {
  return (
    <Image
      quality={90}
      src={inst.image}
      alt={inst.name}
      fill
      loading="eager"
      sizes="(max-width: 1024px) 100vw, 1000px"
      className="object-cover"
      style={{ objectPosition: inst.objectPosition ?? "center" }}
    />
  );
}

interface Props {
  instructors: Instructor[];
  first: number;
  /** The small face in the row for an instructor. */
  faceAt: (i: number) => HTMLElement | null;
  /** Called with the face that is now the portrait, so the row can leave its place empty. */
  onTake: (i: number) => void;
  onClosing: () => void;
  onClosed: () => void;
}

export default function InstructorProfile({ instructors, first, faceAt, onTake, onClosing, onClosed }: Props) {
  const [view, setView] = useState({ index: first, before: -1, dir: 1 });
  const dialog = useRef<HTMLDialogElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const portrait = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const closer = useRef<HTMLButtonElement>(null);
  const opening = useRef<Animation[]>([]);
  const closing = useRef(false);

  const inst = instructors[view.index];
  const before = instructors[view.before];

  useEffect(() => {
    const box = dialog.current!;
    const html = document.documentElement;
    const { overflow, scrollbarGutter } = html.style;
    html.style.overflow = "hidden";
    html.style.scrollbarGutter = "stable"; // the page keeps its width without a scrollbar
    if (!box.open) box.showModal();
    closer.current?.focus();

    const face = faceAt(first);
    if (face && !still()) {
      opening.current = [
        sheet.current!.animate(sheetFrames(face), { duration: 800, easing: OUT }),
        portrait.current!.animate(flight(portrait.current!, face, instructors[first]), { duration: 800, easing: OUT }),
      ];
    }
    onTake(first);
    return () => {
      opening.current.forEach((a) => a.cancel());
      html.style.overflow = overflow;
      html.style.scrollbarGutter = scrollbarGutter;
    };
    // Runs once per opening: the parent mounts a new profile each time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const go = (index: number, dir: number) => {
    const next = (index + instructors.length) % instructors.length;
    if (closing.current || next === view.index) return;
    setView({ index: next, before: view.index, dir });
    onTake(next);
  };

  const close = useCallback(async () => {
    if (closing.current) return;
    closing.current = true;
    onClosing();
    const face = faceAt(view.index);
    if (face && !still()) {
      const options = { duration: 520, easing: "cubic-bezier(0.5, 0, 0.15, 1)", fill: "forwards" } as const;
      content.current!.animate({ opacity: [1, 0] }, { duration: 180, fill: "forwards" });
      let leaving = opening.current.filter((a) => a.playState === "running");
      if (leaving.length && view.index === first) leaving.forEach((a) => a.reverse());
      else {
        leaving.forEach((a) => a.finish());
        leaving = [
          portrait.current!.animate(flight(portrait.current!, face, inst).reverse(), options),
          sheet.current!.animate(sheetFrames(face).reverse(), options),
        ];
      }
      await Promise.allSettled(leaving.map((a) => a.finished));
    }
    dialog.current?.close();
  }, [faceAt, first, inst, onClosing, view.index]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") go(view.index + 1, 1);
    if (e.key === "ArrowLeft") go(view.index - 1, -1);
  };

  const art = instrumentArt[drawingOf[inst.teaches[0]]];
  const step = (n: number) => ({ "--d": n }) as CSSProperties;
  const round = "grid h-12 w-12 place-items-center rounded-full border border-foreground/25 text-foreground transition-colors hover:border-foreground";

  return createPortal(
    <dialog
      ref={dialog}
      aria-labelledby="profile-name"
      onKeyDown={onKeyDown}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClose={onClosed}
      className="stage fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-x-hidden overflow-y-auto overscroll-contain bg-transparent text-foreground backdrop:bg-transparent"
    >
      <div ref={sheet} className="fixed inset-0 bg-background" />

      <div className="relative mx-auto grid min-h-full max-w-7xl content-start gap-8 px-4 pt-20 pb-8 sm:px-6 lg:grid-cols-[auto_1fr] lg:content-center lg:gap-16 lg:px-8 lg:py-10">
        <div ref={portrait} className="relative z-10 h-[40svh] w-full overflow-hidden rounded-3xl bg-card will-change-transform sm:h-[48svh] lg:h-[min(76svh,44rem)] lg:w-[min(61svh,35rem,42vw)]">
          {before && (
            <div key={before.slug} className="absolute inset-0">
              <Portrait inst={before} />
            </div>
          )}
          <div key={inst.slug} style={{ "--dir": view.dir } as CSSProperties} className={cn("absolute inset-0 overflow-hidden", before && "portrait-in")}>
            <div className={cn("absolute inset-0", before && "portrait-in-photo")}>
              <Portrait inst={inst} />
            </div>
          </div>
        </div>

        <div ref={content} className="relative flex min-w-0 flex-col justify-center">
          {art && (
            <svg
              key={`art-${inst.slug}`}
              viewBox="0 0 300 300"
              fill="none"
              stroke="currentColor"
              strokeWidth={LINE * 0.6}
              strokeLinecap="round"
              aria-hidden
              className="profile-art pointer-events-none absolute top-1/2 right-0 h-[min(92svh,52rem)] w-[min(92svh,52rem)] max-w-none translate-x-[22%] -translate-y-1/2 text-teal-light opacity-20"
            >
              {art.map((part, i) => <g key={part.key} style={step(i)}>{part.el}</g>)}
            </svg>
          )}

          <div key={inst.slug} aria-live="polite" className="relative">
            <h2 id="profile-name" className="font-heading text-[clamp(2.2rem,5vw,4.6rem)] leading-[1] font-semibold tracking-[-0.035em] text-balance">
              {inst.name.split(" ").map((word, i) => (
                <span key={i}>
                  <span className="-mb-[0.18em] inline-block overflow-hidden pb-[0.18em] align-top">
                    <span className="profile-word inline-block" style={step(i)}>{word}</span>
                  </span>{" "}
                </span>
              ))}
            </h2>
            <p className="profile-line mt-4 text-lg font-medium text-teal-light" style={step(0)}>{inst.role}</p>
            <p className="profile-line mt-5 max-w-[60ch] leading-relaxed text-foreground/85 lg:text-lg" style={step(1)}>{inst.bio}</p>
            <div className="profile-line mt-8 flex flex-wrap gap-3" style={step(2)}>
              <Link href={`/book?instructor=${inst.slug}`} className="rounded-full bg-brass px-7 py-4 font-semibold text-brass-foreground transition-colors hover:bg-brass-light">
                Book with {inst.shortName}
              </Link>
              <Link href={`/instructors/${inst.slug}`} className="rounded-full border border-foreground/30 px-7 py-4 font-semibold transition-colors hover:border-foreground">
                See full profile
              </Link>
            </div>
          </div>

          <div className="profile-line relative mt-10 flex items-center gap-3" style={step(4)}>
            <button type="button" onClick={() => go(view.index - 1, -1)} aria-label="Previous instructor" className={cn(round, "shrink-0")}>
              <ChevronLeft className="h-5 w-5" />
            </button>
            <ul className="hidden gap-2 sm:flex">
              {instructors.map((other, i) => (
                <li key={other.slug}>
                  <button
                    type="button"
                    onClick={() => go(i, i > view.index ? 1 : -1)}
                    aria-label={other.name}
                    aria-current={i === view.index || undefined}
                    className="relative block h-10 w-10 rounded-full opacity-55 ring-brass transition-[opacity,scale] duration-300 hover:scale-110 hover:opacity-100 aria-[current]:scale-110 aria-[current]:opacity-100 aria-[current]:ring-2"
                  >
                    <Face image={other.image} />
                  </button>
                </li>
              ))}
            </ul>
            <button type="button" onClick={() => go(view.index + 1, 1)} aria-label="Next instructor" className={cn(round, "shrink-0")}>
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      <button ref={closer} type="button" onClick={close} aria-label="Close profile" className={cn(round, "fixed top-4 right-4 z-20 bg-background sm:right-6")}>
        <X className="h-5 w-5" />
      </button>
    </dialog>,
    document.body,
  );
}
