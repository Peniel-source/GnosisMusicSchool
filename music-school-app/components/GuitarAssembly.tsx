"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A guitar that assembles itself as you scroll. Each part flies in from
 * off-axis and locks into place; when a part lands, a label tells you what
 * that part of the instrument stands for in a Gnosis education. At the end
 * the strings draw on and ring.
 *
 * Drawn as one SVG (viewBox 400 x 1000), vertical so it fits phones too.
 */

type Part = {
  id: string;
  /** scroll progress window in which the part travels into place */
  range: [number, number];
  from: { x: number; y: number; rotate: number };
};

const PARTS: Record<string, Part> = {
  body: { id: "body", range: [0.02, 0.2], from: { x: -520, y: 160, rotate: -38 } },
  pickguard: { id: "pickguard", range: [0.14, 0.3], from: { x: 520, y: 220, rotate: 30 } },
  neck: { id: "neck", range: [0.24, 0.42], from: { x: 0, y: -900, rotate: 0 } },
  headstock: { id: "headstock", range: [0.36, 0.5], from: { x: 380, y: -320, rotate: 70 } },
  pickups: { id: "pickups", range: [0.46, 0.6], from: { x: -420, y: -80, rotate: -90 } },
  bridge: { id: "bridge", range: [0.54, 0.66], from: { x: 420, y: 140, rotate: 45 } },
  knobs: { id: "knobs", range: [0.58, 0.7], from: { x: 360, y: 320, rotate: 180 } },
};
const STRINGS_RANGE: [number, number] = [0.68, 0.84];
const RING_AT = 0.86;

const CALLOUTS = [
  { part: "body", side: "left" as const, y: 76, gap: 19, title: "The body", text: "Theory, reading and rhythm: the foundation everything rests on." },
  { part: "neck", side: "right" as const, y: 36, gap: 5, title: "The neck", text: "Technique, scales and chords, built one session at a time." },
  { part: "pickups", side: "right" as const, y: 68, gap: 18, title: "The pickups", text: "Ear training: learning to hear what you play." },
  { part: "headstock", side: "left" as const, y: 9, gap: 8, title: "The tuning", text: "Discipline and patience to keep everything in tune." },
];

/* ── SVG parts ── */

const NUT_Y = 176;
const BRIDGE_Y = 838;
const stringXs = (i: number) => ({ top: 187.5 + i * 5, bottom: 177 + i * 9.2 });
const FRET_YS = Array.from({ length: 21 }, (_, n) => NUT_Y + 760 * (1 - Math.pow(2, -(n + 1) / 12)) * 0.82).filter(
  (y) => y < 590
);

function BodyShape() {
  return (
    <>
      <path
        d="M200 560 C 250 560 262 520 292 514 C 334 507 350 560 334 612 C 322 650 302 668 320 704 C 348 756 372 806 362 864 C 350 934 282 964 200 964 C 118 964 50 934 38 864 C 28 806 52 756 80 704 C 98 668 78 650 66 612 C 50 560 66 507 108 514 C 138 520 150 560 200 560 Z"
        fill="url(#ga-body)"
        stroke="var(--ga-outline)"
        strokeWidth="2"
      />
      {/* bevel highlight */}
      <path
        d="M200 574 C 246 574 262 534 290 528 C 322 523 334 562 320 606"
        fill="none"
        stroke="oklch(1 0 0 / 0.35)"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </>
  );
}

function Pickguard() {
  return (
    <path
      d="M150 600 C 186 588 232 590 262 604 C 276 640 272 690 290 740 C 306 790 294 850 252 880 C 222 900 168 900 140 884 C 112 866 108 826 120 790 C 134 748 122 690 128 650 C 132 624 138 608 150 600 Z"
      fill="var(--ga-guard)"
      stroke="var(--ga-outline)"
      strokeWidth="1.5"
      opacity="0.96"
    />
  );
}

function Neck() {
  return (
    <>
      <rect x="181" y={NUT_Y} width="38" height="430" rx="4" fill="url(#ga-board)" stroke="var(--ga-outline)" strokeWidth="1.5" />
      {FRET_YS.map((y) => (
        <line key={y} x1="182" x2="218" y1={y} y2={y} stroke="var(--ga-fret)" strokeWidth="1.6" />
      ))}
      {[3, 5, 7, 9].map((n) => (
        <circle key={n} cx="200" cy={(FRET_YS[n - 1] + FRET_YS[n - 2]) / 2} r="3.2" fill="var(--ga-inlay)" />
      ))}
      <circle cx="194" cy={(FRET_YS[11] + FRET_YS[10]) / 2} r="3" fill="var(--ga-inlay)" />
      <circle cx="206" cy={(FRET_YS[11] + FRET_YS[10]) / 2} r="3" fill="var(--ga-inlay)" />
    </>
  );
}

function Headstock() {
  return (
    <>
      <path
        d="M183 180 L 170 70 C 168 44 184 28 200 28 C 216 28 232 44 230 70 L 217 180 Z"
        fill="url(#ga-body)"
        stroke="var(--ga-outline)"
        strokeWidth="1.5"
      />
      <rect x="181" y={NUT_Y - 4} width="38" height="6" rx="1" fill="var(--ga-guard)" stroke="var(--ga-outline)" strokeWidth="1" />
      {[62, 100, 138].map((y) => (
        <g key={y}>
          <rect x="150" y={y - 4} width="24" height="8" rx="3" fill="var(--ga-metal)" />
          <circle cx="150" cy={y} r="8" fill="var(--ga-metal)" stroke="var(--ga-outline)" strokeWidth="1" />
          <rect x="226" y={y - 4} width="24" height="8" rx="3" fill="var(--ga-metal)" />
          <circle cx="250" cy={y} r="8" fill="var(--ga-metal)" stroke="var(--ga-outline)" strokeWidth="1" />
          <circle cx="188" cy={y} r="3.5" fill="var(--ga-metal)" />
          <circle cx="212" cy={y} r="3.5" fill="var(--ga-metal)" />
        </g>
      ))}
      <text x="200" y="52" textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--ga-guard)" style={{ fontFamily: "var(--font-playfair), serif", letterSpacing: "0.06em" }}>
        G
      </text>
    </>
  );
}

function Pickups() {
  return (
    <>
      {[672, 748].map((y) => (
        <g key={y}>
          <rect x="166" y={y} width="68" height="20" rx="6" fill="var(--ga-pickup)" stroke="var(--ga-outline)" strokeWidth="1" />
          {Array.from({ length: 6 }, (_, i) => (
            <circle key={i} cx={176 + i * 9.6} cy={y + 10} r="2.6" fill="var(--ga-metal)" />
          ))}
        </g>
      ))}
    </>
  );
}

function Bridge() {
  return (
    <>
      <rect x="164" y={BRIDGE_Y - 8} width="72" height="24" rx="3" fill="var(--ga-metal)" stroke="var(--ga-outline)" strokeWidth="1" />
      {Array.from({ length: 6 }, (_, i) => (
        <rect key={i} x={172 + i * 9.6} y={BRIDGE_Y - 4} width="6" height="10" rx="1" fill="var(--ga-outline)" opacity="0.35" />
      ))}
    </>
  );
}

function Knobs() {
  return (
    <>
      {[
        [270, 804],
        [282, 840],
        [262, 868],
      ].map(([cx, cy]) => (
        <g key={cx + "-" + cy}>
          <circle cx={cx} cy={cy} r="11" fill="var(--ga-knob)" stroke="var(--ga-outline)" strokeWidth="1" />
          <circle cx={cx} cy={cy} r="4" fill="var(--ga-metal)" />
        </g>
      ))}
      <rect x="236" y="882" width="10" height="34" rx="5" transform="rotate(-30 241 899)" fill="var(--ga-metal)" />
    </>
  );
}

const PART_ART: Record<string, () => React.JSX.Element> = {
  body: BodyShape,
  pickguard: Pickguard,
  neck: Neck,
  headstock: Headstock,
  pickups: Pickups,
  bridge: Bridge,
  knobs: Knobs,
};
// Draw order: body first, neck on top of body, hardware last.
const ORDER = ["body", "pickguard", "neck", "headstock", "pickups", "bridge", "knobs"];

function FlyingPart({ part, progress }: { part: Part; progress: MotionValue<number> }) {
  const [a, b] = part.range;
  const x = useTransform(progress, [a, b], [part.from.x, 0], { clamp: true });
  const y = useTransform(progress, [a, b], [part.from.y, 0], { clamp: true });
  const rotate = useTransform(progress, [a, b], [part.from.rotate, 0], { clamp: true });
  const opacity = useTransform(progress, [a, a + (b - a) * 0.35], [0, 1], { clamp: true });
  const Art = PART_ART[part.id];
  return (
    <motion.g style={{ x, y, rotate, opacity, transformBox: "fill-box", transformOrigin: "center" }}>
      <Art />
    </motion.g>
  );
}

function GuitarString({ i, progress, ringing }: { i: number; progress: MotionValue<number>; ringing: boolean }) {
  const [a, b] = STRINGS_RANGE;
  const start = a + (i / 6) * (b - a) * 0.5;
  const pathLength = useTransform(progress, [start, start + (b - a) * 0.5], [0, 1], { clamp: true });
  const { top, bottom } = stringXs(i);
  return (
    <motion.line
      x1={top}
      y1={NUT_Y}
      x2={bottom}
      y2={BRIDGE_Y}
      stroke={ringing ? "var(--primary)" : "var(--ga-string)"}
      strokeWidth={1.9 - i * 0.18}
      strokeLinecap="round"
      style={{ pathLength }}
      className={cn("transition-[stroke] duration-500", ringing && "ga-ring")}
      data-i={i}
    />
  );
}

function GuitarArt({ progress, ringing, assembled }: { progress?: MotionValue<number>; ringing: boolean; assembled?: boolean }) {
  return (
    <svg viewBox="0 0 400 1000" className="h-full w-auto overflow-visible" aria-hidden>
      <defs>
        <linearGradient id="ga-body" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--ga-body-1)" />
          <stop offset="1" stopColor="var(--ga-body-2)" />
        </linearGradient>
        <linearGradient id="ga-board" x1="0" x2="1">
          <stop offset="0" stopColor="var(--ga-board-1)" />
          <stop offset="0.5" stopColor="var(--ga-board-2)" />
          <stop offset="1" stopColor="var(--ga-board-1)" />
        </linearGradient>
        <radialGradient id="ga-glow">
          <stop offset="0" stopColor="var(--primary)" stopOpacity="0.45" />
          <stop offset="1" stopColor="var(--primary)" stopOpacity="0" />
        </radialGradient>
      </defs>

      <ellipse
        cx="200"
        cy="760"
        rx="230"
        ry="260"
        fill="url(#ga-glow)"
        className={cn("transition-opacity duration-700", ringing ? "opacity-100" : "opacity-0")}
      />

      {assembled || !progress
        ? ORDER.map((id) => {
            const Art = PART_ART[id];
            return <Art key={id} />;
          })
        : ORDER.map((id) => <FlyingPart key={id} part={PARTS[id]} progress={progress} />)}

      {Array.from({ length: 6 }, (_, i) =>
        assembled || !progress ? (
          <line
            key={i}
            x1={stringXs(i).top}
            y1={NUT_Y}
            x2={stringXs(i).bottom}
            y2={BRIDGE_Y}
            stroke="var(--ga-string)"
            strokeWidth={1.9 - i * 0.18}
          />
        ) : (
          <GuitarString key={i} i={i} progress={progress} ringing={ringing} />
        )
      )}
    </svg>
  );
}

function Callout({
  title,
  text,
  side,
  y,
  gap,
  visible,
}: {
  title: string;
  text: string;
  side: "left" | "right";
  y: number;
  gap: number;
  visible: boolean;
}) {
  return (
    <div
      className={cn(
        "absolute hidden w-[200px] transition-all duration-500 ease-out sm:block lg:w-[230px]",
        side === "left" ? "text-right" : "",
        visible ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
      )}
      style={{ top: `${y}%`, [side === "left" ? "right" : "left"]: `calc(50% + ${gap}svh)` }}
    >
      <div className={cn("mb-1.5 flex items-center gap-2", side === "left" && "flex-row-reverse")}>
        <span className="h-2 w-2 shrink-0 rounded-full bg-primary shadow-[0_0_12px_var(--glow)]" />
        <span className={cn("h-px flex-1 bg-gradient-to-r", side === "left" ? "from-transparent to-primary/60" : "from-primary/60 to-transparent")} />
      </div>
      <p className="font-heading text-sm font-bold text-foreground sm:text-base">{title}</p>
      <p className="hidden text-xs leading-snug text-muted-foreground sm:block">{text}</p>
    </div>
  );
}

export default function GuitarAssembly() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const [p, setP] = useState(0);

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    // Only re-render when crossing a meaningful threshold.
    const snapped = Math.round(v * 50) / 50;
    if (snapped !== p) setP(snapped);
  });
  const guitarScale = useTransform(scrollYProgress, [0.84, 0.95], [1, 0.62]);

  const ringing = p >= RING_AT;
  const landed = (id: string) => p >= PARTS[id].range[1] - 0.01;
  const lastLanded = [...CALLOUTS].sort((a, b) => PARTS[b.part].range[1] - PARTS[a.part].range[1]).find((c) => landed(c.part));
  const mobileCaption = lastLanded && !ringing ? `${lastLanded.title}: ${lastLanded.text}` : "";

  const finale = (
    <div className="text-center">
      <h2 className="mb-3 font-heading text-3xl font-bold text-foreground text-balance sm:text-4xl lg:text-5xl">
        Every great player is built <span className="gradient-text">piece by piece.</span>
      </h2>
      <p className="mx-auto mb-6 max-w-md text-sm text-muted-foreground sm:text-base">
        Lead guitar and bass lessons for every level, at our Teshie studio, at home or online.
      </p>
      <Link
        href="/registration"
        className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-bold text-primary-foreground teal-glow transition-opacity hover:opacity-90"
      >
        Start guitar lessons <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );

  if (reduce) {
    return (
      <section ref={ref} className="relative bg-background py-20 lg:py-28">
        <div className="relative mx-auto h-[70vh] max-w-4xl">
          <div className="absolute inset-0 flex justify-center">
            <GuitarArt ringing={false} assembled />
          </div>
          {CALLOUTS.map((c) => (
            <Callout key={c.title} {...c} visible />
          ))}
        </div>
        <div className="mt-12 px-4">{finale}</div>
      </section>
    );
  }

  return (
    <section ref={ref} className="relative h-[380vh] bg-background">
      <div className="sticky top-0 flex h-[100svh] flex-col overflow-hidden px-4 pt-20 pb-6">
        {/* intro copy, fades as the guitar completes */}
        <div
          className={cn(
            "pointer-events-none absolute inset-x-0 top-20 z-10 px-4 text-center transition-all duration-500 sm:top-24",
            p >= 0.8 && "-translate-y-4 opacity-0"
          )}
        >
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">Lead guitar · Bass</p>
          <p className="mt-2 font-heading text-xl font-bold text-foreground sm:text-2xl">Keep scrolling to build a guitar</p>
          <p className="mx-auto mt-3 h-10 max-w-xs text-xs leading-snug text-muted-foreground sm:hidden">{mobileCaption}</p>
        </div>

        <div className="relative mx-auto mt-14 w-full max-w-5xl flex-1 sm:mt-16">
          <motion.div
            className="absolute inset-0 flex justify-center"
            style={{ scale: guitarScale, transformOrigin: "50% 0%" }}
          >
            <GuitarArt progress={scrollYProgress} ringing={ringing} />
          </motion.div>
          {CALLOUTS.map((c) => (
            <Callout key={c.title} {...c} visible={landed(c.part) && !ringing} />
          ))}
        </div>

        <div
          className={cn(
            "absolute inset-x-0 bottom-8 z-10 px-4 transition-all duration-700 ease-out sm:bottom-12",
            p >= 0.9 ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-6 opacity-0"
          )}
        >
          {finale}
        </div>
      </div>
    </section>
  );
}
