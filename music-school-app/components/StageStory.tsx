"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { cn } from "@/lib/utils";

/**
 * A performance told by scrolling. Photos of students on stage fly in around
 * the words and lock into a wall, then the finale opens out from the middle
 * and fills the screen.
 */

interface Tile {
  src: string;
  alt: string;
  /** Place in the wall: 6×10 grid on phones, 10×6 from the lg breakpoint. */
  place: string;
  /** Where it flies in from, in % of the screen, and its starting tilt. */
  from: [x: number, y: number, tilt: number];
  /** Scroll position (0 to 1) at which it starts moving. */
  at: number;
  focus?: string;
}

const tiles: Tile[] = [
  { src: "keyboardist", alt: "A young keyboard player concentrating on the keys", place: "col-[1/4] row-[1/5] lg:col-[1/4] lg:row-[1/7]", from: [-70, -10, -14], at: 0, focus: "40% 40%" },
  { src: "singing-orange-mic", alt: "A student in a green Gnosis shirt singing", place: "col-[4/7] row-[7/11] lg:col-[8/11] lg:row-[1/7]", from: [70, 20, 14], at: 0.2, focus: "46% 30%" },
  { src: "dance", alt: "Students dancing on stage", place: "col-[4/7] row-[1/5] lg:col-[4/8] lg:row-[1/3]", from: [20, -80, 12], at: 0.4, focus: "50% 50%" },
  { src: "cheering", alt: "Students cheering", place: "col-[1/4] row-[7/11] lg:col-[4/8] lg:row-[5/7]", from: [-20, 80, -12], at: 0.47, focus: "72% 60%" },
];

const lines = [
  { from: 0, text: "It starts with one pair of hands." },
  { from: 0.2, text: "Then a voice joins in." },
  { from: 0.4, text: "Then nobody can stand still." },
];

const TRAVEL = 0.13;
const FINALE = 0.66;

const easeOut = (t: number) => 1 - (1 - t) ** 3;

function StageTile({ tile, progress }: { tile: Tile; progress: MotionValue<number> }) {
  const [x, y, tilt] = tile.from;
  const transform = useTransform(progress, (v) => {
    const left = 1 - easeOut(Math.min(1, Math.max(0, (v - tile.at) / TRAVEL)));
    return `translate3d(${x * left}vw, ${y * left}vh, 0) rotate(${tilt * left}deg)`;
  });
  return (
    <motion.div style={{ transform }} className={cn("relative overflow-hidden rounded-xl shadow-xl lg:rounded-2xl", tile.place)}>
      <Photo tile={tile} />
    </motion.div>
  );
}

function Photo({ tile }: { tile: Tile }) {
  return (
    <Image
      quality={90}
      src={`/stage/${tile.src}.jpeg`}
      alt={tile.alt}
      fill
      sizes="(max-width: 1024px) 80vw, 45vw"
      className="object-cover"
      style={{ objectPosition: tile.focus }}
    />
  );
}

function Finale({ className }: { className?: string }) {
  return (
    <div className={cn("absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/50 to-transparent px-6 pt-32 pb-10 text-white sm:px-10 lg:px-16 lg:pb-14", className)}>
      <h2 className="max-w-3xl font-heading text-4xl font-semibold leading-[0.98] tracking-[-0.035em] text-balance sm:text-6xl lg:text-8xl">
        Your first lesson can lead here.
      </h2>
      <Link
        href="/book"
        className="mt-6 inline-flex items-center gap-2 rounded-full bg-brass px-7 py-3 font-semibold text-brass-foreground transition-colors hover:bg-brass-light"
      >
        Book an intro lesson
      </Link>
    </div>
  );
}

const finalePhoto = (
  <Image
    quality={90}
    src="/stage/trophy.jpeg"
    alt="Gnosis students in party masks lifting a trophy together"
    fill
    sizes="(max-aspect-ratio: 3/2) 150vh, 100vw"
    className="object-cover"
    style={{ objectPosition: "58% 40%" }}
  />
);

const wall = "grid grid-cols-6 grid-rows-10 gap-2 lg:grid-cols-10 lg:grid-rows-6 lg:gap-3";
const middle = "col-[1/7] row-[5/7] lg:col-[4/8] lg:row-[3/5] flex items-center justify-center px-4 text-center";
const lineText = "font-heading text-3xl font-semibold tracking-[-0.03em] leading-tight text-foreground text-balance sm:text-5xl";

export default function StageStory() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const [line, setLine] = useState(0);
  const [finale, setFinale] = useState(false);

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    setLine(lines.findLastIndex((l) => v >= l.from));
    setFinale(v > FINALE + 0.14);
  });

  // A window onto the finale photo opens from the middle. The window grows while
  // the photo inside shrinks by the same amount, so only layers move and nothing
  // is repainted (a clip-path here made the page hitch).
  const open = useTransform(scrollYProgress, [FINALE, FINALE + 0.17], [0.04, 1], { clamp: true });
  const windowTransform = useTransform(open, (o) => `scale(${o})`);
  const photoTransform = useTransform(open, (o) => `scale(${(1.2 - 0.2 * o) / o})`);
  const opacity = useTransform(open, (o) => (o > 0.04 ? 1 : 0));

  if (reduce) {
    return (
      <section aria-label="Gnosis students on stage" data-stage className="stage py-16">
        <div className={cn(wall, "mx-auto h-[90svh] max-w-7xl px-4")}>
          {tiles.map((t) => (
            <div key={t.src} className={cn("relative overflow-hidden rounded-xl", t.place)}>
              <Photo tile={t} />
            </div>
          ))}
          <div className={middle}>
            <p className={lineText}>On stage, together.</p>
          </div>
        </div>
        <div className="relative mt-4 h-[80svh] overflow-hidden">
          {finalePhoto}
          <Finale />
        </div>
      </section>
    );
  }

  return (
    <section ref={ref} aria-label="Gnosis students on stage" data-stage className="stage relative h-[360vh]">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div className={cn(wall, "absolute inset-0 px-2 pt-20 pb-2 lg:px-3 lg:pb-3")}>
          <div className={cn(middle, "relative")}>
            {lines.map((l, i) => (
              <p
                key={l.text}
                className={cn(
                  lineText,
                  "absolute inset-x-4 transition-[opacity,translate] duration-500",
                  i === line ? "opacity-100" : i < line ? "-translate-y-6 opacity-0" : "translate-y-6 opacity-0",
                )}
              >
                {l.text}
              </p>
            ))}
          </div>
          {tiles.map((t) => (
            <StageTile key={t.src} tile={t} progress={scrollYProgress} />
          ))}
        </div>

        <motion.div style={{ transform: windowTransform, opacity }} className="pointer-events-none absolute inset-0 overflow-hidden will-change-transform">
          <motion.div style={{ transform: photoTransform }} className="absolute inset-0 will-change-transform">
            {finalePhoto}
          </motion.div>
        </motion.div>
        <Finale
          className={cn("transition-[opacity,translate,visibility] duration-500", finale ? "opacity-100" : "invisible translate-y-8 opacity-0")}
        />
      </div>
    </section>
  );
}
