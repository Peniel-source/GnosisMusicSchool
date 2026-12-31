"use client";

import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark";
import { THEME_STORAGE_KEY } from "./theme-script";

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

const getSnapshot = (): Theme =>
  document.documentElement.classList.contains("dark") ? "dark" : "light";

// The server can't know the visitor's theme; null lets UI render a neutral placeholder.
const getServerSnapshot = (): Theme | null => null;

export function useTheme() {
  return useSyncExternalStore<Theme | null>(subscribe, getSnapshot, getServerSnapshot);
}

function apply(theme: Theme) {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    /* private mode: theme still applies for this visit */
  }
}

/** Radius of the ring's picture, which is then scaled up to fill the screen. */
const RING = 380;

/** A circle whose edge ripples like a plucked string, as an SVG path. */
function rippled() {
  const points = Array.from({ length: 181 }, (_, i) => {
    const turn = (i / 180) * Math.PI * 2;
    const d = RING + Math.sin(turn * 9) * 4 + Math.sin(turn * 14) * 3;
    return `${(400 + Math.cos(turn) * d).toFixed(1)} ${(400 + Math.sin(turn) * d).toFixed(1)}`;
  });
  return `M${points.join("L")}Z`;
}

/**
 * Switches theme. Where supported, the new theme rings out from the button
 * like a sound wave with a thin line of brass on its edge (View Transitions
 * API); otherwise colours cross-fade.
 */
export function setTheme(theme: Theme, origin?: { x: number; y: number }) {
  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!document.startViewTransition || reduce) {
    if (!reduce) root.classList.add("theme-fade");
    apply(theme);
    if (!reduce) window.setTimeout(() => root.classList.remove("theme-fade"), 400);
    return;
  }

  const x = origin?.x ?? window.innerWidth - 40;
  const y = origin?.y ?? 40;
  const reach = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y)) + 40;

  // Only a plain circle and a scaled picture move, so the switch keeps its frame rate.
  const ring = document.createElement("div");
  ring.style.cssText = "position:fixed;left:calc(50% - 400px);top:calc(50% - 400px);width:800px;height:800px;pointer-events:none;view-transition-name:theme-ring";
  ring.innerHTML = `<svg width="800" height="800" fill="none"><path d="${rippled()}" stroke="#f8bb4d" stroke-width="2"/></svg>`;

  const transition = document.startViewTransition(() => {
    apply(theme);
    document.body.append(ring);
  });
  transition.ready
    .then(() => {
      const timing = { duration: 900, easing: "cubic-bezier(0.5, 0, 0.2, 1)", fill: "both" } as const;
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${reach}px at ${x}px ${y}px)`] },
        { ...timing, pseudoElement: "::view-transition-new(root)" }
      );
      const place = `translate(${x - window.innerWidth / 2}px, ${y - window.innerHeight / 2}px)`;
      root.animate(
        { transform: [`${place} scale(0) rotate(0deg)`, `${place} scale(${reach / RING}) rotate(50deg)`] },
        { ...timing, pseudoElement: "::view-transition-new(theme-ring)" }
      ).onfinish = () => ring.remove();
    })
    .catch(() => {});
  transition.finished.finally(() => ring.remove());
}
