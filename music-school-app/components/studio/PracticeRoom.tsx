"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Minus, Plus } from "lucide-react";
import { audio } from "@/lib/sound";

export type SavePractice = (prev: { error: string | null; ok?: boolean }, form: FormData) => Promise<{ error: string | null; ok?: boolean }>;

const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

/** A practice timer that writes to the practice log, and a metronome that keeps time. */
export default function PracticeRoom({
  instruments,
  save,
  playing,
  onPlaying,
}: {
  instruments: { slug: string; label: string }[];
  save: SavePractice;
  playing: boolean;
  onPlaying: (on: boolean) => void;
}) {
  const [seconds, setSeconds] = useState(0);
  const [picked, setPicked] = useState("");
  const instrument = (instruments.find((i) => i.slug === picked) ?? instruments[0])?.slug ?? "";
  const [state, send, saving] = useActionState(async (prev: { error: string | null; ok?: boolean }, form: FormData) => {
    const result = await save(prev, form);
    if (!result.error) setSeconds(0);
    return result;
  }, { error: null });

  // Counts from the clock, so a sleeping tab still gets the right time.
  useEffect(() => {
    if (!playing) return;
    const from = Date.now() - seconds * 1000;
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - from) / 1000)), 500);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the start time is fixed when the timer starts
  }, [playing]);

  const minutes = Math.min(600, Math.max(1, Math.round(seconds / 60)));
  function store() {
    onPlaying(false);
    const form = new FormData();
    form.set("minutes", String(minutes));
    form.set("instrument", instrument);
    startTransition(() => send(form));
  }

  return (
    <div className="grid h-full gap-6 sm:grid-cols-[1fr_auto]">
      <div className="flex flex-col">
        <h2 className="studio-title">Practice room</h2>
        <p aria-live="off" className="mt-3 text-[clamp(3.4rem,7vw,5.2rem)] leading-none font-semibold tracking-[-0.04em] tabular-nums">{clock(seconds)}</p>
        {instruments.length > 1 && (
          <select aria-label="Instrument" value={instrument} onChange={(e) => setPicked(e.target.value)} className="mt-3 self-start rounded-lg border border-border bg-background px-3 py-2 text-sm">
            {instruments.map((i) => <option key={i.slug} value={i.slug}>{i.label}</option>)}
          </select>
        )}
        <div className="mt-auto flex flex-wrap items-center gap-3 pt-5">
          <button type="button" onClick={() => onPlaying(!playing)} className="rounded-full bg-brass px-6 py-3 font-semibold text-brass-foreground transition-[background-color,transform] hover:bg-brass-light active:scale-95">
            {playing ? "Pause" : seconds ? "Carry on" : "Start practising"}
          </button>
          {seconds > 0 && (
            <button type="button" disabled={saving} onClick={store} className="rounded-full border border-foreground/30 px-5 py-3 font-semibold transition-colors hover:border-foreground disabled:opacity-60">
              {saving ? "Saving" : `Save ${minutes} ${minutes === 1 ? "minute" : "minutes"}`}
            </button>
          )}
        </div>
        <p role="status" className="mt-3 min-h-5 text-sm text-muted-foreground">
          {state.error ?? (state.ok && !seconds ? "Saved to your practice log." : <>Practised earlier? <Link href="/portal/practice" className="font-medium text-primary hover:underline">Add it to your log</Link></>)}
        </p>
      </div>
      <Metronome />
    </div>
  );
}

function Metronome() {
  const [bpm, setBpm] = useState(90);
  const [on, setOn] = useState(false);
  const arm = useRef<SVGGElement>(null);

  useEffect(() => {
    if (!on) return;
    const ctx = audio();
    const beat = 60 / bpm;
    let next = ctx.currentTime + 0.08, count = 0;
    // Clicks are booked a little ahead on the audio clock, so they never drift.
    const book = () => {
      while (next < ctx.currentTime + 0.25) {
        const osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.frequency.value = count % 4 ? 1050 : 1500;
        gain.gain.setValueAtTime(0.22, next);
        gain.gain.exponentialRampToValueAtTime(0.0001, next + 0.05);
        osc.connect(gain).connect(ctx.destination);
        osc.start(next);
        osc.stop(next + 0.06);
        next += beat;
        count++;
      }
    };
    book();
    const timer = setInterval(book, 90);
    const swing = arm.current?.animate(
      [{ transform: "rotate(-26deg)" }, { transform: "rotate(26deg)" }],
      { duration: beat * 1000, iterations: Infinity, direction: "alternate", easing: "ease-in-out", delay: 80 }
    );
    return () => {
      clearInterval(timer);
      swing?.cancel();
    };
  }, [on, bpm]);

  const change = (by: number) => setBpm((b) => Math.min(208, Math.max(40, b + by)));
  return (
    <div className="flex items-center gap-5 sm:flex-col sm:gap-2">
      <button type="button" aria-pressed={on} aria-label={on ? "Stop the metronome" : "Start the metronome"} onClick={() => setOn(!on)} className="rounded-xl transition-transform active:scale-95">
        <svg viewBox="0 0 120 130" className="h-32 w-auto">
          <path d="M44 6h32l24 118H20Z" fill="var(--surface-2)" stroke="var(--primary)" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M28 98h64" stroke="var(--primary)" strokeWidth="2" />
          {[24, 38, 52, 66, 80].map((y) => <path key={y} d={`M56 ${y}h8`} stroke="var(--primary)" strokeWidth="1.5" opacity="0.6" />)}
          <g ref={arm} className="metronome-arm">
            <path d="M60 98V14" stroke="var(--foreground)" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M52 0h16l-3 13H55Z" transform={`translate(0 ${20 + ((bpm - 40) / 168) * 52})`} fill="var(--brass)" />
          </g>
        </svg>
      </button>
      <div className="flex items-center gap-1">
        <button type="button" aria-label="Slower" onClick={() => change(-4)} className="rounded-full p-2 hover:bg-muted"><Minus className="h-4 w-4" /></button>
        <span className="w-20 text-center text-sm tabular-nums"><strong className="text-lg">{bpm}</strong> bpm</span>
        <button type="button" aria-label="Faster" onClick={() => change(4)} className="rounded-full p-2 hover:bg-muted"><Plus className="h-4 w-4" /></button>
      </div>
    </div>
  );
}
