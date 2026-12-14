"use client";

import { useEffect, useRef } from "react";
import { useMotionValueEvent, useReducedMotion, useScroll, useVelocity } from "framer-motion";
import { cn } from "@/lib/utils";

/**
 * Six guitar strings that ring when you scroll past (a strum in the scroll
 * direction) or run a pointer across them. Paths are updated directly in a
 * requestAnimationFrame loop that only runs while a string is moving and the
 * band is on screen, so it costs nothing at rest.
 */

const W = 1000;
const H = 150;
const STRINGS = [
  { y: 30, width: 0.9, hz: 30 },  // high e
  { y: 48, width: 1.2, hz: 27 },
  { y: 66, width: 1.5, hz: 24 },
  { y: 84, width: 1.9, hz: 21 },
  { y: 102, width: 2.3, hz: 18 },
  { y: 120, width: 2.8, hz: 15 }, // low E
];
// fret positions (rule of 18), drawn as a fretboard behind the strings
const FRETS = Array.from({ length: 12 }, (_, i) => W * (1 - Math.pow(2, -(i + 1) / 12)) * 1.9).filter((x) => x < W);
const INLAYS = [3, 5, 7, 9].map((n) => (FRETS[n - 1] + FRETS[n - 2]) / 2);

type Vib = { amp: number; phase: number; at: number };

function pathFor(y: number, v: Vib) {
  const d = v.amp * Math.sin(v.phase);
  const cx = v.at * W;
  return `M0 ${y} Q ${cx} ${y + d * 2} ${W} ${y}`;
}

export default function GuitarStrings({ caption, className }: { caption?: string; className?: string }) {
  const reduce = useReducedMotion();
  const svgRef = useRef<SVGSVGElement>(null);
  const pathRefs = useRef<(SVGPathElement | null)[]>([]);
  const glowRefs = useRef<(SVGPathElement | null)[]>([]);
  const vib = useRef<Vib[]>(STRINGS.map(() => ({ amp: 0, phase: 0, at: 0.5 })));
  const raf = useRef<number | null>(null);
  const inView = useRef(false);
  const lastPointerY = useRef<number | null>(null);
  const tick = useRef<(t: number) => void>(() => {});
  const lastT = useRef(0);

  const { scrollY } = useScroll();
  const velocity = useVelocity(scrollY);

  const start = () => {
    if (raf.current === null && inView.current && !reduce) {
      lastT.current = performance.now();
      raf.current = requestAnimationFrame((t) => tick.current(t));
    }
  };

  const pluck = (i: number, amp: number, at: number) => {
    const v = vib.current[i];
    v.amp = Math.min(12, Math.max(v.amp, amp));
    v.at = Math.min(0.85, Math.max(0.15, at));
    start();
  };

  useEffect(() => {
    tick.current = (t: number) => {
      const dt = Math.min(0.05, (t - lastT.current) / 1000);
      lastT.current = t;
      let moving = false;
      vib.current.forEach((v, i) => {
        if (v.amp < 0.05) {
          v.amp = 0;
        } else {
          moving = true;
          v.phase += dt * STRINGS[i].hz * Math.PI * 2;
          v.amp *= Math.exp(-dt * 2.6);
        }
        const d = pathFor(STRINGS[i].y, v);
        pathRefs.current[i]?.setAttribute("d", d);
        const glow = glowRefs.current[i];
        if (glow) {
          glow.setAttribute("d", d);
          glow.style.opacity = String(Math.min(0.9, v.amp / 8));
        }
      });
      raf.current = moving && inView.current ? requestAnimationFrame((n) => tick.current(n)) : null;
    };
  });

  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => {
      inView.current = entry.isIntersecting;
    });
    io.observe(el);
    return () => {
      io.disconnect();
      if (raf.current !== null) cancelAnimationFrame(raf.current);
      raf.current = null;
    };
  }, []);

  // A scroll "strum": strings ring one after another in the scroll direction.
  const strumCooldown = useRef(0);
  useMotionValueEvent(velocity, "change", (v) => {
    if (reduce || !inView.current) return;
    const speed = Math.abs(v);
    const now = performance.now();
    if (speed < 250 || now - strumCooldown.current < 180) return;
    strumCooldown.current = now;
    const amp = Math.min(10, speed / 220);
    const order = v > 0 ? [...STRINGS.keys()].reverse() : [...STRINGS.keys()];
    order.forEach((i, n) => window.setTimeout(() => pluck(i, amp * (0.75 + Math.random() * 0.5), 0.3 + Math.random() * 0.4), n * 28));
  });

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (reduce) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const y = ((e.clientY - rect.top) / rect.height) * H;
    const x = (e.clientX - rect.left) / rect.width;
    const prev = lastPointerY.current;
    lastPointerY.current = y;
    if (prev === null) return;
    const speed = Math.abs(y - prev);
    STRINGS.forEach((s, i) => {
      if ((prev - s.y) * (y - s.y) <= 0 && prev !== y) pluck(i, Math.min(10, 2 + speed * 0.8), x);
    });
  };

  return (
    <div className={cn("relative overflow-hidden bg-surface py-8 sm:py-10", className)}>
      {caption && (
        <p className="relative z-10 mb-2 px-4 text-center text-[11px] font-semibold uppercase tracking-[0.25em] text-muted-foreground">
          {caption}
        </p>
      )}
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className="block h-28 w-full touch-pan-y sm:h-36"
        onPointerMove={onPointerMove}
        onPointerLeave={() => (lastPointerY.current = null)}
        aria-hidden
      >
        <defs>
          <linearGradient id="gs-board" x1="0" x2="1">
            <stop offset="0" stopColor="var(--surface-2)" stopOpacity="0" />
            <stop offset="0.15" stopColor="var(--surface-2)" stopOpacity="1" />
            <stop offset="0.85" stopColor="var(--surface-2)" stopOpacity="1" />
            <stop offset="1" stopColor="var(--surface-2)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect x="0" y="18" width={W} height="114" fill="url(#gs-board)" />
        {FRETS.map((x) => (
          <line key={x} x1={x} x2={x} y1="18" y2="132" stroke="var(--border)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        ))}
        {INLAYS.map((x) => (
          <ellipse key={x} cx={x} cy="75" rx="4" ry="5" fill="var(--primary)" opacity="0.25" />
        ))}
        {STRINGS.map((s, i) => (
          <g key={s.y}>
            <path
              ref={(el) => {
                glowRefs.current[i] = el;
              }}
              d={`M0 ${s.y} Q ${W / 2} ${s.y} ${W} ${s.y}`}
              fill="none"
              stroke="var(--primary)"
              strokeWidth={s.width + 4}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              style={{ opacity: 0, filter: "blur(3px)" }}
            />
            <path
              ref={(el) => {
                pathRefs.current[i] = el;
              }}
              d={`M0 ${s.y} Q ${W / 2} ${s.y} ${W} ${s.y}`}
              fill="none"
              stroke="var(--string)"
              strokeWidth={s.width}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </g>
        ))}
      </svg>
    </div>
  );
}
