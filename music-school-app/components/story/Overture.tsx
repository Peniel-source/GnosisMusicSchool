"use client";

import { Fee } from "@/components/SchoolSettings";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { instrumentToSlug } from "@/lib/roadmap";
import { SHAPES } from "@/lib/strings/format";
import { createStrings, FIELD, INSTRUMENTS, ONE_STRING, STAVE, type Look } from "@/lib/strings/renderer";
import { cn } from "@/lib/utils";
import type { Instructor } from "@/lib/instructors";
import { instrumentArt, LINE } from "../instrument-art";
import InstructorFaces from "./InstructorFaces";

/**
 * The opening of the homepage. One set of strings plays every part: a wave of
 * sound, then a single string, then each instrument in turn, and finally the
 * lines of a stave that lead into the piano. Scrolling moves it along.
 */

export interface Instrument {
  name: string;
  description: string;
}

const SCENES = 3 + SHAPES.length;
const LAST = SCENES - 1;
/** How far text stays readable either side of its scene, in scenes. */
const HOLD = 0.24;
const FADE = 0.17;

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

/** Where everything sits for a scene. Wide screens put instruments beside the words, phones above them. */
function look(scene: number, aspect: number): Look {
  const wide = aspect > 1;
  if (scene <= 0) return { row: FIELD, box: [aspect * 1.08, wide ? 0.36 : 0.24, 0, wide ? -0.6 : -0.72], feel: [wide ? 0.5 : 0.24, 0, 0.7, 0.75], light: [aspect * 0.4, -0.5, 1] };
  if (scene === 1) return { row: ONE_STRING, box: [aspect * 1.08, 1, 0, -0.12], feel: [0.035, 0, 1, 1.1], light: [0, -0.12, 0.5] };
  if (scene >= LAST) return { row: STAVE, box: [aspect * 1.08, 0.34, 0, -0.42], feel: [0.07, 0, 0.8, 0.9], light: [0, -0.4, 0.6] };
  const size = wide ? Math.min(0.74, aspect * 0.46) : Math.min(0.46, aspect * 0.8);
  const x = wide ? aspect * 0.44 : 0;
  const y = wide ? -0.03 : 0.3;
  return { row: INSTRUMENTS + scene - 2, box: [size, size, x, y], feel: [0, 1, 1, 1.05], light: [x, y, 0.95] };
}

const REDUCED = "(prefers-reduced-motion: reduce)";
function useReduced() {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(REDUCED);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(REDUCED).matches,
    () => false
  );
}

const actions = (
  <div className="mt-8 flex flex-wrap gap-3">
    <Link href="/book" className="rounded-full bg-brass px-7 py-4 font-semibold text-brass-foreground transition-colors hover:bg-brass-light">
      Book an intro lesson for <Fee of="intro" />
    </Link>
    <Link href="/pricing" className="rounded-full border border-foreground/30 bg-background/70 px-7 py-4 font-semibold text-foreground transition-colors hover:border-foreground">
      See monthly fees
    </Link>
  </div>
);

const bigText = "font-heading font-semibold tracking-[-0.035em] text-balance text-foreground";

function Opening({ instructors, onProfile }: { instructors: Instructor[]; onProfile?: (open: boolean) => void }) {
  return (
    <>
      <h1 className={cn(bigText, "max-w-[13ch] text-[clamp(2.9rem,min(8.2vw,13.5svh),8rem)] leading-[0.95]")}>
        Learn music from people who perform it
      </h1>
      <p className="mt-6 max-w-[46ch] text-lg leading-relaxed text-foreground/80">
        {instructors.length} working musicians teach kids, teens and adults in Teshie, Accra. Start at age 6 or at 60. No experience needed.
      </p>
      {actions}
      <InstructorFaces instructors={instructors} onOpenChange={onProfile} />
    </>
  );
}

function InstrumentText({ inst }: { inst: Instrument }) {
  return (
    <>
      <h3 className={cn(bigText, "text-[clamp(3.2rem,8.6vw,8.5rem)] leading-[0.92]")}>{inst.name}</h3>
      <p className="mt-5 max-w-[42ch] text-base leading-relaxed text-foreground/80 lg:text-lg">{inst.description}</p>
      <Link
        href={`/roadmap/${instrumentToSlug(inst.name)}`}
        className="mt-6 inline-block border-b border-brass pb-1 font-semibold text-brass transition-colors hover:text-brass-light"
      >
        See what you learn on {inst.name === "Voicing" ? "voice" : inst.name.toLowerCase()}
      </Link>
    </>
  );
}

/** The same content standing still, for reduced motion or a browser without WebGL 2. */
function StillOverture({ instruments, instructors }: { instruments: Instrument[]; instructors: Instructor[] }) {
  return (
    <section data-stage className="stage px-4 pt-36 pb-24 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <Opening instructors={instructors} />
        <div id="instruments" className="mt-24 grid scroll-mt-24 gap-x-12 gap-y-16 md:grid-cols-2">
          {instruments.map((inst) => (
            <div key={inst.name}>
              <svg viewBox="0 0 300 300" className="mb-6 h-56 w-56" fill="none" stroke="currentColor" strokeWidth={LINE} strokeLinecap="round" aria-hidden>
                {instrumentArt[inst.name].map((part) => <g key={part.key}>{part.el}</g>)}
              </svg>
              <InstrumentText inst={inst} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function Overture({ instruments, instructors }: { instruments: Instrument[]; instructors: Instructor[] }) {
  const reduced = useReduced();
  const [unsupported, setUnsupported] = useState(false);
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  /** An open profile covers the strings, so they rest until it closes. */
  const covered = useRef(false);
  const onProfile = useCallback((open: boolean) => {
    covered.current = open;
  }, []);
  const ordered = SHAPES.map((name) => instruments.find((i) => i.name === name)!);

  useEffect(() => {
    const root = section.current;
    const surface = canvas.current;
    if (!root || !surface || reduced) return;

    let strings: ReturnType<typeof createStrings> = null;
    try {
      strings = createStrings(surface);
    } catch (error) {
      console.error(error);
    }
    if (!strings) {
      queueMicrotask(() => setUnsupported(true));
      return;
    }
    const gl = strings;

    let gone = false;
    let ready = false;
    fetch("/strings.bin")
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`strings.bin: ${r.status}`))))
      .then((file) => {
        if (gone) return;
        gl.loadInstruments(file);
        ready = true;
      })
      .catch(() => !gone && setUnsupported(true));

    const scenes = [...root.querySelectorAll<HTMLElement>("[data-scene]")];
    const dots = [...root.querySelectorAll<HTMLElement>("[data-dot]")];
    const rail = root.querySelector<HTMLElement>("[data-rail]")!;

    // Measured on resize only, so scrolling never makes the browser lay out the page.
    let top = 0, travel = 1, width = 1, height = 1;
    let quality = Math.min(window.devicePixelRatio || 1, 2);
    let glow = true;
    const fit = () => gl.resize(width, height, quality, glow);
    const measure = () => {
      const rect = root.getBoundingClientRect();
      top = rect.top + window.scrollY;
      const w = surface.clientWidth, h = surface.clientHeight;
      travel = Math.max(1, rect.height - h);
      if (w === width && h === height) return;
      width = w;
      height = h;
      fit();
    };

    let raf = 0, last = 0, time = 0, shown = -1, current = -1;
    const mouse = { x: 0, y: 0, tx: 0, ty: 0, pull: 0, want: 0 };
    let slow = 0, counted = 0;

    const words = (at: number) => {
      scenes.forEach((el, i) => {
        const off = at - i;
        // The opening is there from the start, and the last scene scrolls away with the page.
        const away = (i === 0 && off < 0) || (i === LAST && off > 0) ? 0 : Math.abs(off);
        const opacity = clamp(1 - (away - HOLD) / FADE);
        const on = opacity > 0;
        if (on || el.dataset.on !== "0") {
          el.style.opacity = String(opacity);
          el.style.transform = `translate3d(0, ${(-off * 90).toFixed(1)}px, 0)`;
          if ((el.dataset.on === "1") !== on) {
            el.dataset.on = on ? "1" : "0";
            el.style.visibility = on ? "visible" : "hidden";
          }
        }
      });
      const here = Math.round(at);
      if (here === current) return;
      current = here;
      dots.forEach((el, i) => el.toggleAttribute("data-current", i === here - 2));
      rail.toggleAttribute("data-shown", here >= 2 && here < LAST);
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (covered.current) {
        last = counted = 0;
        return;
      }
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      // If this device can't keep up, draw fewer pixels rather than fewer frames.
      if (last && ++counted > 30) {
        slow = now - last > 20 ? slow + 1 : Math.max(0, slow - 0.5);
        if (slow > 12 && (glow || quality > 0.75)) {
          if (quality > 1) quality = Math.max(1, quality - 0.5);
          else if (glow) glow = false;
          else quality = 0.75;
          slow = counted = 0;
          fit();
        }
      }
      last = now;
      time += dt;

      const target = clamp((window.scrollY - top) / travel) * LAST;
      // Glide after the scroll position; jump if it is far away (a link or a reload).
      shown = shown < 0 || Math.abs(target - shown) > 2.5 ? target : shown + (target - shown) * (1 - Math.exp(-dt * 9));
      if (Math.abs(target - shown) < 0.0005) shown = target;

      const ease = 1 - Math.exp(-dt * 6);
      mouse.x += (mouse.tx - mouse.x) * ease;
      mouse.y += (mouse.ty - mouse.y) * ease;
      mouse.pull += (mouse.want - mouse.pull) * ease;

      const at = ready ? shown : Math.min(shown, 1);
      const scene = Math.min(LAST - 1, Math.floor(at));
      const aspect = width / height;
      const local = at - scene;
      gl.draw({
        from: look(scene, aspect),
        to: look(scene + 1, aspect),
        morph: clamp((local - 0.2) / 0.6),
        time,
        turn: [(at - Math.round(at)) * -1.1 + (mouse.x / aspect) * 0.35 + Math.sin(time * 0.5) * 0.1, -mouse.y * 0.18],
        pointer: [mouse.x, mouse.y, mouse.pull],
      });
      words(shown);
    };

    const start = () => {
      if (raf || document.hidden) return;
      last = counted = slow = 0;
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      mouse.tx = ((e.clientX / width) * 2 - 1) * (width / height);
      mouse.ty = 1 - (e.clientY / height) * 2;
      if (!mouse.want) {
        mouse.x = mouse.tx;
        mouse.y = mouse.ty;
      }
      mouse.want = 1;
    };
    const onLeave = () => (mouse.want = 0);

    let visible = false;
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else stop();
    });
    const onHidden = () => (document.hidden ? stop() : visible && start());
    const onLost = (e: Event) => {
      e.preventDefault();
      stop();
      setUnsupported(true);
    };

    measure();
    const sized = new ResizeObserver(measure);
    sized.observe(surface);
    sized.observe(document.body);
    seen.observe(root);
    root.addEventListener("pointermove", onMove, { passive: true });
    root.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", onHidden);
    surface.addEventListener("webglcontextlost", onLost);
    return () => {
      gone = true;
      stop();
      seen.disconnect();
      sized.disconnect();
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onHidden);
      surface.removeEventListener("webglcontextlost", onLost);
      gl.destroy();
    };
  }, [reduced]);

  if (reduced || unsupported) return <StillOverture instruments={ordered} instructors={instructors} />;

  const goTo = (scene: number) => {
    const root = section.current;
    if (!root) return;
    const top = root.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + ((root.offsetHeight - canvas.current!.clientHeight) * scene) / LAST, behavior: "smooth" });
  };

  const scene = "absolute inset-x-0 will-change-transform";
  const column = "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8";
  const hidden = { opacity: 0, visibility: "hidden" } as const;

  return (
    <section
      ref={section}
      data-stage
      aria-label="The instruments we teach"
      className="stage relative [--scene:85svh] lg:[--scene:100svh]"
      style={{ height: `calc(${LAST} * var(--scene) + 100svh)` }}
    >
      {/* Where links to /#instruments land: the first instrument */}
      <span id="instruments" className="absolute" style={{ top: "calc(2 * var(--scene))" }} />

      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <canvas ref={canvas} aria-hidden className="absolute inset-0 h-full w-full" />

        <div data-scene className={cn(scene, "top-[max(6.5rem,15svh)]")}>
          {/* Keeps the strings from running through the small text */}
          <div aria-hidden className="absolute -inset-y-24 left-0 w-full bg-[radial-gradient(ellipse_55%_50%_at_22%_62%,var(--background)_35%,transparent)] max-lg:hidden" />
          <div className={cn(column, "relative")}>
            <Opening instructors={instructors} onProfile={onProfile} />
          </div>
        </div>

        <div data-scene style={hidden} className={cn(scene, "top-[20svh] px-4 text-center")}>
          <p className={cn(bigText, "mx-auto max-w-[16ch] text-[clamp(2.4rem,6vw,5.5rem)] leading-none")}>It starts with a single string</p>
        </div>

        {ordered.map((inst) => (
          <div key={inst.name} data-scene style={hidden} className={cn(scene, "bottom-[max(4.5rem,9svh)] lg:top-1/2 lg:bottom-auto")}>
            <div className={cn(column, "lg:-translate-y-1/2")}>
              <div className="lg:w-[52%]">
                <InstrumentText inst={inst} />
              </div>
            </div>
          </div>
        ))}

        <div data-scene style={hidden} className={cn(scene, "top-[20svh] px-4 text-center")}>
          <p className={cn(bigText, "mx-auto max-w-[18ch] text-[clamp(2.4rem,6vw,5.5rem)] leading-none")}>Then you learn to read it, note by note</p>
        </div>

        {/* Jump to an instrument */}
        <nav
          data-rail
          aria-label="Instruments"
          className="invisible absolute inset-x-0 bottom-6 opacity-0 transition-[opacity,visibility] duration-300 data-shown:visible data-shown:opacity-100"
        >
          <ul className="mx-auto flex max-w-7xl gap-2 px-4 sm:px-6 lg:gap-7 lg:px-8">
            {ordered.map((inst, i) => (
              <li key={inst.name} className="flex-1 lg:flex-none">
                <button
                  type="button"
                  data-dot
                  onClick={() => goTo(i + 2)}
                  aria-label={`Go to ${inst.name}`}
                  className="w-full border-t-2 border-foreground/25 pt-3 text-left text-sm text-foreground/60 transition-colors hover:text-foreground data-current:border-teal-light data-current:text-foreground"
                >
                  <span className="hidden lg:inline">{inst.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </section>
  );
}
