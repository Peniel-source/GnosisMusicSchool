"use client";

import { useEffect, useRef } from "react";

// Gnosis brand teal palette
const COLORS = ["#00c4b0", "#00d9c8", "#009e90", "#ccfaf6", "#33d4c4"];

/**
 * Tiny teal dots drifting up behind the hero. They are drawn once, twice over
 * one above the other, and CSS slides that picture up in a seamless loop
 * (.particles-drift in globals.css). Don't redraw them every frame: that used
 * to keep the whole site busy even when nobody was scrolling.
 * Fills its nearest positioned parent. Off on phones and for reduced motion.
 */
export default function AntigravityParticles() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const area = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !area || !ctx) return;
    if (window.matchMedia("(pointer: coarse), (prefers-reduced-motion: reduce)").matches) return;

    const draw = () => {
      const { clientWidth: w, clientHeight: h } = area;
      if (canvas.width === w && canvas.height === h * 2) return;
      canvas.width = w;
      canvas.height = h * 2;
      const count = Math.min(Math.floor((w * h) / 10000), 80);
      for (let i = 0; i < count; i++) {
        const x = Math.random() * w;
        const size = Math.random() * 1.5 + 0.4;
        // Kept clear of the edges so no dot is cut where the loop joins.
        const y = 2 + Math.random() * (h - 4);
        ctx.globalAlpha = Math.random() * 0.5 + 0.1;
        ctx.fillStyle = COLORS[Math.floor(Math.random() * COLORS.length)];
        for (const top of [0, h]) {
          ctx.beginPath();
          ctx.arc(x, y + top, size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const observer = new ResizeObserver(draw);
    observer.observe(area);
    return () => observer.disconnect();
  }, []);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden opacity-15 dark:opacity-45">
      <canvas ref={canvasRef} className="particles-drift absolute top-0 left-0 pointer-coarse:hidden motion-reduce:hidden" />
    </div>
  );
}
