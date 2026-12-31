"use client";

import { Volume2, VolumeX } from "lucide-react";
import { setSound, useSound } from "@/lib/sound";
import { cn } from "@/lib/utils";

export default function SoundToggle({ className }: { className?: string }) {
  const on = useSound();
  const Icon = on ? Volume2 : VolumeX;
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => setSound(!on)}
      className={cn("inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-medium text-foreground/80 transition-colors hover:border-primary hover:text-foreground", className)}
    >
      <Icon className="h-4 w-4" /> {on ? "Sound on" : "Sound off"}
    </button>
  );
}
