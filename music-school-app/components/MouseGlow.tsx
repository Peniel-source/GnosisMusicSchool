"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

const QUERY = "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";
const RADIUS = 350;
const subscribe = (cb: () => void) => {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

// Soft teal glow that follows the mouse. Desktop only: phones have no mouse,
// and a full-screen layer like this is expensive for iPhone Safari.
// Only the small glow itself is moved, so nothing is redrawn or re-rendered
// when the mouse moves.
export default function MouseGlow() {
  const ref = useRef<HTMLDivElement>(null);
  const enabled = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );

  useEffect(() => {
    if (!enabled) return;
    let raf = 0;
    const onMove = (e: MouseEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (ref.current) ref.current.style.transform = `translate3d(${e.clientX - RADIUS}px, ${e.clientY - RADIUS}px, 0)`;
      });
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => {
      window.removeEventListener("mousemove", onMove);
      cancelAnimationFrame(raf);
    };
  }, [enabled]);

  if (!enabled) return null;
  return (
    <div
      ref={ref}
      aria-hidden
      className="pointer-events-none fixed top-0 left-0 z-10 opacity-30 will-change-transform"
      style={{
        width: RADIUS * 2,
        height: RADIUS * 2,
        // Off screen until the mouse first moves.
        transform: `translate3d(${-RADIUS * 3}px, 0, 0)`,
        background: "radial-gradient(circle closest-side, oklch(0.72 0.155 182 / 0.15), transparent)",
      }}
    />
  );
}
