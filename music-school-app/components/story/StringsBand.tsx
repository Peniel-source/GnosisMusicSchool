"use client";

import { useEffect, useRef } from "react";
import { SHAPES } from "@/lib/strings/format";
import { createStrings, FIELD, INSTRUMENTS, ONE_STRING, STAVE, type Look } from "@/lib/strings/renderer";
import type { StringsShape } from "@/lib/strings/shape";
import { cn } from "@/lib/utils";

function look(shape: StringsShape, aspect: number, centred: boolean, at = 0): Look {
  const wide = aspect > 1.15 && !centred;
  if (shape === "string") return { row: ONE_STRING, box: [aspect * 1.08, 1, 0, at], feel: [0.05, 0, 1, 1.1], light: [0, 0, 0.6] };
  if (shape === "stave") return { row: STAVE, box: [aspect * 1.08, 0.4, 0, 0], feel: [0.07, 0, 0.7, 0.9], light: [0, 0, 0.6] };
  const n = SHAPES.indexOf(shape);
  if (n < 0) return { row: FIELD, box: [aspect * 1.08, 0.34, 0, -0.62], feel: [0.45, 0, 0.6, 0.75], light: [aspect * 0.5, -0.3, 1] };
  const size = centred ? Math.min(0.78, aspect * 0.8) : wide ? Math.min(0.78, aspect * 0.42) : Math.min(0.62, aspect * 0.85);
  const x = wide ? aspect * 0.52 : 0;
  return { row: INSTRUMENTS + n, box: [size, size, x, 0], feel: [0, 1, wide || centred ? 0.95 : 0.3, 1], light: [x, 0, 0.95] };
}

/**
 * The homepage strings as a backdrop. Fills its parent and flows from one
 * shape into the next whenever `shape` changes. Draws only while on screen,
 * and rests as a still picture for reduced motion.
 */
export default function StringsBand({
  shape = "wave",
  centred = false,
  at = 0,
  pluck = 0,
  className,
}: {
  shape?: StringsShape;
  /** Put instruments in the middle instead of beside the words. */
  centred?: boolean;
  /** Height of the single string, from -1 at the bottom to 1 at the top. */
  at?: number;
  /** Raise this number to make the strings ring. */
  pluck?: number;
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const wanted = useRef<{ shape: StringsShape; pluck: number }>({ shape, pluck });
  const wake = useRef<() => void>(() => {});

  useEffect(() => {
    wanted.current = { shape, pluck };
    wake.current();
  }, [shape, pluck]);

  useEffect(() => {
    const surface = canvas.current!;
    const area = surface.parentElement!;
    let strings: ReturnType<typeof createStrings> = null;
    try {
      strings = createStrings(surface);
    } catch (error) {
      console.error(error);
    }
    // Without WebGL 2 the stage colour behind the canvas is enough.
    if (!strings) {
      surface.style.display = "none";
      return;
    }
    const gl = strings;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");

    let gone = false, ready = false;
    let from: StringsShape = "wave", to: StringsShape = "wave", morph = 1;
    let width = 1, height = 1, quality = Math.min(window.devicePixelRatio || 1, 1.5), glow = true;
    let raf = 0, last = 0, time = 0, slow = 0, ring = 0, rung = wanted.current.pluck;
    const mouse = { x: 0, y: 0, tx: 0, ty: 0, pull: 0, want: 0 };

    const paint = () => {
      const aspect = width / height;
      const shake = (l: Look): Look => ({ ...l, feel: [l.feel[0] + ring * 0.09, l.feel[1], l.feel[2], l.feel[3] + ring * 0.5] });
      gl.draw({
        from: shake(look(from, aspect, centred, at)),
        to: shake(look(to, aspect, centred, at)),
        morph,
        time,
        turn: [(mouse.x / aspect) * 0.4 + Math.sin(time * 0.5) * 0.16, -mouse.y * 0.18],
        pointer: [mouse.x, mouse.y, mouse.pull],
      });
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      // Inside [data-rest] the shape is drawn, then left as a picture.
      if (morph >= 1 && ready && to === wanted.current.shape && surface.closest("[data-rest]")) {
        last = 0;
        return;
      }
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      if (last) slow = now - last > 20 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 14 && (glow || quality > 0.75)) {
        if (quality > 1) quality = 1;
        else if (glow) glow = false;
        else quality = 0.75;
        slow = 0;
        gl.resize(width, height, quality, glow);
      }
      last = now;
      time += dt;

      const next = ready ? wanted.current.shape : "wave";
      if (next !== to && morph >= 1) {
        from = to;
        to = next;
        morph = 0;
      }
      morph = Math.min(1, morph + dt / 1.1);
      if (wanted.current.pluck !== rung) {
        rung = wanted.current.pluck;
        ring = 1;
      }
      ring *= Math.exp(-dt * 2.6);
      const ease = 1 - Math.exp(-dt * 6);
      mouse.x += (mouse.tx - mouse.x) * ease;
      mouse.y += (mouse.ty - mouse.y) * ease;
      mouse.pull += (mouse.want - mouse.pull) * ease;
      paint();
    };

    let visible = false;
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const start = () => {
      if (gone || !visible || document.hidden) return;
      if (still.matches) {
        from = to = ready ? wanted.current.shape : "wave";
        morph = 1;
        time = 2;
        return paint();
      }
      if (raf) return;
      last = slow = 0;
      raf = requestAnimationFrame(frame);
    };
    wake.current = () => still.matches && start();

    const fit = () => {
      const w = surface.clientWidth, h = surface.clientHeight;
      if (!w || !h || (w === width && h === height)) return;
      width = w;
      height = h;
      gl.resize(w, h, quality, glow);
      paint();
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const box = surface.getBoundingClientRect();
      mouse.tx = (((e.clientX - box.left) / width) * 2 - 1) * (width / height);
      mouse.ty = 1 - ((e.clientY - box.top) / height) * 2;
      mouse.want = 1;
    };
    const onLeave = () => (mouse.want = 0);
    const onHidden = () => (document.hidden ? stop() : start());
    const onLost = (e: Event) => {
      e.preventDefault();
      gone = true;
      stop();
      surface.style.display = "none";
    };

    fetch("/strings.bin")
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`strings.bin: ${r.status}`))))
      .then((file) => {
        if (gone) return;
        gl.loadInstruments(file);
        ready = true;
        wake.current();
      })
      .catch(() => {}); // the wave needs no file, so it simply stays a wave

    fit();
    const sized = new ResizeObserver(fit);
    sized.observe(surface);
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else stop();
    });
    seen.observe(surface);
    area.addEventListener("pointermove", onMove, { passive: true });
    area.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", onHidden);
    surface.addEventListener("webglcontextlost", onLost);
    return () => {
      gone = true;
      wake.current = () => {};
      stop();
      sized.disconnect();
      seen.disconnect();
      area.removeEventListener("pointermove", onMove);
      area.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onHidden);
      surface.removeEventListener("webglcontextlost", onLost);
      gl.destroy();
    };
  }, [centred, at]);

  return <canvas ref={canvas} aria-hidden className={cn("absolute inset-0 h-full w-full", className)} />;
}
