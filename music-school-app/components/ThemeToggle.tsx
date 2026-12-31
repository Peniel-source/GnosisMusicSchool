"use client";

import { cn } from "@/lib/utils";
import { setTheme, useTheme } from "@/lib/theme";

const RAYS = [0, 45, 90, 135, 180, 225, 270, 315];

/** A sun that folds its rays in and turns into a moon (.theme-sun in globals.css). */
export default function ThemeToggle({ className }: { className?: string }) {
  const theme = useTheme();
  const isDark = theme === "dark";
  const label = theme === null ? "Toggle colour theme" : isDark ? "Switch to light mode" : "Switch to dark mode";

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        setTheme(isDark ? "light" : "dark", { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
      }}
      className={cn(
        "relative inline-flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-border",
        "bg-surface/60 text-foreground/80 transition-colors hover:border-primary/50 hover:text-primary",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className
      )}
    >
      <svg viewBox="0 0 24 24" aria-hidden className="theme-sun h-5 w-5" data-moon={isDark || undefined}>
        <mask id="theme-bite">
          <rect width="24" height="24" fill="#fff" />
          <circle className="theme-bite" cx="26" cy="4" r="7" fill="#000" />
        </mask>
        <circle className="theme-disc" cx="12" cy="12" r="8" fill="currentColor" mask="url(#theme-bite)" />
        <g className="theme-rays" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          {RAYS.map((a) => <line key={a} x1="12" y1="1.8" x2="12" y2="4.2" transform={`rotate(${a} 12 12)`} />)}
        </g>
      </svg>
    </button>
  );
}
