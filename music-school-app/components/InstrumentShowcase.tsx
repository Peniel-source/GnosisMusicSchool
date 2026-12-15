"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { instrumentToSlug } from "@/lib/roadmap";
import { instrumentArt, type ArtPart } from "./instrument-art";

export type ShowcaseInstrument = { name: string; image: string; description: string };

/**
 * "Instruments We Teach" as one pinned scroll story. Each instrument gets a
 * chapter: its photo wipes in, and a line drawing of the instrument builds
 * itself part by part beside it.
 */

const ease = [0.22, 1, 0.36, 1] as const;

function FlyingPart({ part, progress, range }: { part: ArtPart; progress: MotionValue<number>; range: [number, number] }) {
  const [a, b] = range;
  const x = useTransform(progress, [a, b], [part.from.x, 0], { clamp: true });
  const y = useTransform(progress, [a, b], [part.from.y, 0], { clamp: true });
  const rotate = useTransform(progress, [a, b], [part.from.r, 0], { clamp: true });
  const opacity = useTransform(progress, [a, a + (b - a) * 0.4], [0, 1], { clamp: true });
  return (
    <motion.g style={{ x, y, rotate, opacity, transformBox: "fill-box", transformOrigin: "center" }}>{part.el}</motion.g>
  );
}

function Art({ parts, progress, window }: { parts: ArtPart[]; progress?: MotionValue<number>; window?: [number, number] }) {
  return (
    <svg
      viewBox="0 0 300 300"
      className="ia-art h-full w-full overflow-visible text-foreground"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {parts.map((part, i) => {
        if (!progress || !window) return <g key={part.key}>{part.el}</g>;
        // Parts land one after another across the first ~70% of the chapter.
        const [a, b] = window;
        const span = b - a;
        const start = a + span * 0.04 + (i / parts.length) * span * 0.5;
        return <FlyingPart key={part.key} part={part} progress={progress} range={[start, start + span * 0.22]} />;
      })}
    </svg>
  );
}

function PhotoLayer({
  inst,
  i,
  count,
  progress,
}: {
  inst: ShowcaseInstrument;
  i: number;
  count: number;
  progress: MotionValue<number>;
}) {
  const at = i / count;
  const reveal = useTransform(progress, [at - 0.05, at + 0.01], [100, 0], { clamp: true });
  const clipPath = useTransform(reveal, (v) => `inset(${v}% 0% 0% 0%)`);
  const scale = useTransform(progress, [at - 0.05, at + 1 / count], [1.18, 1], { clamp: true });
  return (
    <motion.div className="absolute inset-0" style={i === 0 ? undefined : { clipPath }}>
      <motion.div className="absolute inset-0" style={{ scale }}>
        <Image quality={90} src={inst.image} alt={`${inst.name} lessons at Gnosis`} fill sizes="(max-width: 1024px) 100vw, 65vw" className="object-cover" />
      </motion.div>
    </motion.div>
  );
}

export default function InstrumentShowcase({ instruments }: { instruments: ShowcaseInstrument[] }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const n = instruments.length;

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    const next = Math.min(n - 1, Math.max(0, Math.floor(v * n)));
    if (next !== active) setActive(next);
  });
  const bar = useTransform(scrollYProgress, [0, 1], [0, 1]);

  const goTo = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const travel = el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: top + travel * ((i + 0.62) / n), behavior: "smooth" });
  };

  const heading = (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-4 lg:mb-8">
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-primary">Six instruments · one academy</p>
        <h2 className="font-heading text-3xl font-bold text-foreground sm:text-4xl lg:text-5xl">Instruments We Teach</h2>
      </div>
      <p className="hidden max-w-sm text-sm text-muted-foreground md:block">
        From classical piano to electric guitar. Keep scrolling and watch each one come together.
      </p>
    </div>
  );

  if (reduce) {
    return (
      <section id="instruments" ref={ref} className="bg-surface py-20 lg:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {heading}
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {instruments.map((inst) => (
              <Link
                key={inst.name}
                href={`/roadmap/${instrumentToSlug(inst.name)}`}
                className="group overflow-hidden rounded-3xl border border-border bg-card"
              >
                <div className="relative aspect-[4/3]">
                  <Image quality={90} src={inst.image} alt="" fill sizes="33vw" className="object-cover" />
                </div>
                <div className="flex gap-4 p-5">
                  <div className="h-20 w-20 shrink-0">
                    <Art parts={instrumentArt[inst.name]} />
                  </div>
                  <div>
                    <h3 className="font-heading text-xl font-bold text-foreground">{inst.name}</h3>
                    <p className="text-sm text-muted-foreground">{inst.description}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    );
  }

  const current = instruments[active];

  return (
    <section id="instruments" ref={ref} className="relative bg-surface" style={{ height: `${n * 85 + 100}vh` }}>
      <div className="sticky top-0 flex h-[100svh] flex-col overflow-hidden pt-20 pb-6 lg:pt-24 lg:pb-10">
        <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 sm:px-6 lg:px-8">
          {heading}

          <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-10">
            {/* photo stage */}
            <div className="relative min-h-0 overflow-hidden rounded-[2rem] shadow-2xl ring-1 ring-border max-lg:h-[36svh] max-lg:flex-none">
              {instruments.map((inst, i) => (
                <PhotoLayer key={inst.name} inst={inst} i={i} count={n} progress={scrollYProgress} />
              ))}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
              <div className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-4 sm:inset-x-8 sm:bottom-7">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={active}
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.5, ease }}
                    className="text-white"
                  >
                    <p className="font-heading text-sm font-semibold tracking-widest text-white/70">
                      {String(active + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
                    </p>
                    <h3 className="font-heading text-4xl font-black leading-none sm:text-6xl lg:text-7xl">{current.name}</h3>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            {/* drawing + copy */}
            <div className="flex min-h-0 min-w-0 flex-col">
              <div className="relative mx-auto my-2 aspect-square min-h-0 w-full max-w-[min(100%,22svh)] lg:my-0 lg:max-w-[min(100%,52svh)] lg:flex-1">
                <div className="absolute inset-[6%] rounded-full bg-primary/10 blur-2xl" />
                {instruments.map((inst, i) => (
                  <div
                    key={inst.name}
                    className={cn("absolute inset-0 transition-opacity duration-500", i === active ? "opacity-100" : "opacity-0")}
                  >
                    <Art parts={instrumentArt[inst.name]} progress={scrollYProgress} window={[i / n, (i + 1) / n]} />
                  </div>
                ))}
              </div>

              <div className="min-h-[6.5rem] lg:min-h-[9rem]">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={active}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.4, ease }}
                  >
                    <p className="mb-2 text-sm leading-relaxed text-muted-foreground sm:mb-3 sm:text-base">{current.description}</p>
                    <Link
                      href={`/roadmap/${instrumentToSlug(current.name)}`}
                      className="group inline-flex items-center gap-2 text-sm font-semibold text-primary"
                    >
                      View the {current.name.toLowerCase()} roadmap
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </Link>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* chapter nav */}
              <div className="-mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:mt-3 lg:flex-wrap lg:overflow-visible lg:px-0">
                {instruments.map((inst, i) => (
                  <button
                    key={inst.name}
                    type="button"
                    onClick={() => goTo(i)}
                    className={cn(
                      "shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                      i === active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border text-muted-foreground hover:border-primary/50 hover:text-primary"
                    )}
                  >
                    {inst.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-4 h-1 overflow-hidden rounded-full bg-border lg:mt-6">
            <motion.div className="h-full origin-left rounded-full bg-primary" style={{ scaleX: bar }} />
          </div>
        </div>
      </div>
    </section>
  );
}
