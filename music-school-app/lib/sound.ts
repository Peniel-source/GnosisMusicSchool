"use client";

import { useSyncExternalStore } from "react";

/** Short plucked notes for the forms and the student studio. Off until the visitor turns it on. */

const KEY = "gnosis-sound";
const listeners = new Set<() => void>();
let context: AudioContext | null = null;

const isOn = () => {
  try {
    return localStorage.getItem(KEY) === "on";
  } catch {
    return false;
  }
};

export function setSound(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {}
  listeners.forEach((l) => l());
  if (on) playNote(72);
}

export function useSound() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    isOn,
    () => false
  );
}

export function audio() {
  context ??= new AudioContext();
  if (context.state === "suspended") void context.resume();
  return context;
}

/** @param midi note number, 60 is middle C. @param wait seconds from now. */
export function playNote(midi: number, wait = 0, { force = false } = {}) {
  if (!force && !isOn()) return;
  // Browsers hold sound back until the first click or key press.
  if (!navigator.userActivation?.hasBeenActive) return;
  const ctx = audio();
  const at = ctx.currentTime + wait;
  const hz = 440 * 2 ** ((midi - 69) / 12);
  const out = ctx.createGain();
  out.gain.setValueAtTime(0, at);
  out.gain.linearRampToValueAtTime(0.16, at + 0.006);
  out.gain.exponentialRampToValueAtTime(0.0001, at + 1.4);
  out.connect(ctx.destination);
  // Three partials that fade at their own pace: close to a soft plucked string.
  for (const [n, level] of [[1, 1], [2, 0.35], [3, 0.12]]) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = n === 1 ? "triangle" : "sine";
    osc.frequency.value = hz * n;
    gain.gain.setValueAtTime(level, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + 1.4 / n);
    osc.connect(gain).connect(out);
    osc.start(at);
    osc.stop(at + 1.5);
  }
}
