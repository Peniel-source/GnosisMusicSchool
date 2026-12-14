"use client";

import { useCallback, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  type MotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import { Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";

/* ── keyboard layout: two octaves from middle C, plus the top C ── */

const FIRST_C = 60; // MIDI middle C
const WHITE_OFFSETS = [0, 2, 4, 5, 7, 9, 11];
const BLACK_OFFSETS: Record<number, number> = { 1: 0, 3: 1, 6: 3, 8: 4, 10: 5 }; // semitone -> white key it sits after

const whiteKeys = [...[0, 1].flatMap((o) => WHITE_OFFSETS.map((s) => FIRST_C + o * 12 + s)), FIRST_C + 24];
const blackKeys = [0, 1].flatMap((o) =>
  Object.entries(BLACK_OFFSETS).map(([semi, afterWhite]) => ({
    midi: FIRST_C + o * 12 + Number(semi),
    after: o * 7 + afterWhite,
  }))
);
const WHITE_COUNT = whiteKeys.length;

/* ── what the keys "play" as you scroll: a scale, then chords ── */

const melody: number[][] = [
  [60], [62], [64], [65], [67], [69], [71], [72],
  [60, 64, 67], [65, 69, 72], [67, 71, 74], [62, 65, 69], [67, 71, 74, 77],
  [72, 76, 79, 84],
];

const stages = [
  {
    kicker: "01 · Learn",
    title: "Every journey starts with a single note.",
    body: "Reading, rhythm and theory from day one, taught by performers who remember what it felt like to begin.",
  },
  {
    kicker: "02 · Practise",
    title: "Scales become second nature.",
    body: "Structured two-hour sessions build technique, ear training and the habits that make progress stick.",
  },
  {
    kicker: "03 · Create",
    title: "Then the chords start to sing.",
    body: "Gospel, highlife, afrobeats, jazz and classical. Find the sound that is yours.",
  },
  {
    kicker: "04 · Perform",
    title: "And one day, you take the stage.",
    body: "Recitals, Children in Worship and our Carol Service give every student a moment in the spotlight.",
  },
];

/* ── tiny Web Audio piano (off until the visitor turns it on) ── */

function usePianoSound() {
  const ctxRef = useRef<AudioContext | null>(null);

  const ensure = useCallback(() => {
    if (!ctxRef.current) {
      const Ctor =
        window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      ctxRef.current = new Ctor();
    }
    if (ctxRef.current.state === "suspended") void ctxRef.current.resume();
    return ctxRef.current;
  }, []);

  const play = useCallback(
    (notes: number[]) => {
      const ctx = ensure();
      if (!ctx) return;
      const now = ctx.currentTime;
      const master = ctx.createGain();
      master.gain.value = 0.18 / Math.sqrt(notes.length);
      master.connect(ctx.destination);
      notes.forEach((midi, i) => {
        const freq = 440 * Math.pow(2, (midi - 69) / 12);
        const t = now + i * 0.018; // light roll on chords
        [
          { type: "triangle" as OscillatorType, mult: 1, gain: 1 },
          { type: "sine" as OscillatorType, mult: 2, gain: 0.25 },
        ].forEach(({ type, mult, gain }) => {
          const osc = ctx.createOscillator();
          const env = ctx.createGain();
          osc.type = type;
          osc.frequency.value = freq * mult;
          env.gain.setValueAtTime(0, t);
          env.gain.linearRampToValueAtTime(gain, t + 0.006);
          env.gain.exponentialRampToValueAtTime(0.001, t + 1.4);
          osc.connect(env).connect(master);
          osc.start(t);
          osc.stop(t + 1.5);
        });
      });
    },
    [ensure]
  );

  return { play, ensure };
}

/* ── the keyboard itself ── */

function Keyboard({
  pressed,
  onPress,
  className,
}: {
  pressed: Set<number>;
  onPress: (midi: number) => void;
  className?: string;
}) {
  const whitePct = 100 / WHITE_COUNT;
  const blackPct = whitePct * 0.6;

  return (
    <div
      className={cn("relative w-full select-none", className)}
      style={{ aspectRatio: `${WHITE_COUNT} / 4.6` }}
      role="group"
      aria-label="Interactive piano keyboard"
    >
      {/* key bed */}
      <div className="absolute -inset-x-2 -top-3 -bottom-2 rounded-xl bg-[var(--key-black)] shadow-2xl" />
      <div className="absolute inset-x-0 -top-3 h-3 rounded-t-xl bg-gradient-to-b from-primary/60 to-transparent opacity-60" />

      <div className="absolute inset-0 flex">
        {whiteKeys.map((midi) => {
          const on = pressed.has(midi);
          return (
            <button
              key={midi}
              type="button"
              tabIndex={-1}
              aria-hidden
              onPointerDown={() => onPress(midi)}
              className="relative h-full flex-1 px-[1px] outline-none"
            >
              <span
                className={cn(
                  "block h-full rounded-b-md border border-[var(--key-white-edge)] transition-[transform,background,box-shadow] duration-150 ease-out",
                  on
                    ? "translate-y-[3px] bg-gradient-to-b from-[var(--key-white)] via-[var(--key-white)] to-primary/45 shadow-[0_0_24px_var(--glow)]"
                    : "bg-gradient-to-b from-[var(--key-white)] to-[var(--key-white)] shadow-[inset_0_-6px_0_var(--key-white-edge)]"
                )}
              />
            </button>
          );
        })}
      </div>

      {blackKeys.map(({ midi, after }) => {
        const on = pressed.has(midi);
        return (
          <button
            key={midi}
            type="button"
            tabIndex={-1}
            aria-hidden
            onPointerDown={() => onPress(midi)}
            className="absolute top-0 z-10 h-[62%] outline-none"
            style={{ left: `${(after + 1) * whitePct - blackPct / 2}%`, width: `${blackPct}%` }}
          >
            <span
              className={cn(
                "block h-full rounded-b-[4px] bg-gradient-to-b from-[var(--key-black)] to-black transition-[transform,box-shadow] duration-150",
                on
                  ? "translate-y-[2px] shadow-[0_0_18px_var(--glow),inset_0_-3px_0_var(--primary)]"
                  : "shadow-[inset_0_-5px_0_oklch(0.35_0.01_258),0_3px_4px_oklch(0_0_0/0.4)]"
              )}
            />
          </button>
        );
      })}

      {/* notes that float up from pressed keys */}
      <AnimatePresence>
        {[...pressed].map((midi) => {
          const white = whiteKeys.indexOf(midi);
          const black = blackKeys.find((b) => b.midi === midi);
          const left = white >= 0 ? (white + 0.5) * whitePct : ((black?.after ?? 0) + 1) * whitePct;
          return (
            <motion.span
              key={`note-${midi}`}
              initial={{ opacity: 0, y: 0, scale: 0.6 }}
              animate={{ opacity: [0, 1, 0], y: -70, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.1, ease: "easeOut" }}
              className="pointer-events-none absolute -top-4 -translate-x-1/2 font-heading text-xl text-primary sm:text-2xl"
              style={{ left: `${left}%` }}
            >
              {midi % 2 ? "♪" : "♫"}
            </motion.span>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

/* ── section ── */

export default function ScrollPiano() {
  const sectionRef = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const [step, setStep] = useState(-1);
  const [stage, setStage] = useState(0);
  const [tapped, setTapped] = useState<number | null>(null);
  const [sound, setSound] = useState(false);
  const { play, ensure } = usePianoSound();

  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end end"] });
  const tilt = useTransform(scrollYProgress, [0, 0.18], [48, 0]);
  const lift = useTransform(scrollYProgress, [0, 0.18], [0.86, 1]);
  const glowOpacity = useTransform(scrollYProgress, [0, 0.2, 0.9, 1], [0.2, 0.7, 1, 0.6]);

  useMotionValueEvent(scrollYProgress, "change", (p) => {
    if (reduce) return;
    const t = (p - 0.08) / 0.86;
    const next = t < 0 ? -1 : Math.min(melody.length - 1, Math.floor(t * melody.length));
    setStage(Math.max(0, Math.min(stages.length - 1, Math.floor(t * stages.length))));
    if (next !== step) {
      setStep(next);
      if (sound && next >= 0) play(melody[next]);
    }
  });

  const pressed = new Set<number>(step >= 0 ? melody[step] : []);
  if (tapped !== null) pressed.add(tapped);

  const onPress = (midi: number) => {
    play([midi]);
    setTapped(midi);
    window.setTimeout(() => setTapped((cur) => (cur === midi ? null : cur)), 220);
  };

  const soundButton = (
    <button
      type="button"
      onClick={() => {
        if (!sound) ensure();
        setSound((s) => !s);
      }}
      aria-pressed={sound}
      className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/70 px-4 py-2 text-xs font-semibold text-foreground/80 backdrop-blur-sm transition-colors hover:border-primary/50 hover:text-primary"
    >
      {sound ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
      {sound ? "Sound on" : "Sound off"}
    </button>
  );

  /* Reduced motion: a calm, static version with a playable keyboard. */
  if (reduce) {
    return (
      <section ref={sectionRef} id="journey" className="relative bg-background py-20 lg:py-28">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <p className="mb-3 text-center text-xs font-semibold uppercase tracking-widest text-primary">Your musical journey</p>
          <div className="mb-12 grid gap-6 sm:grid-cols-2">
            {stages.map((s) => (
              <div key={s.kicker} className="rounded-2xl border border-border bg-surface p-6">
                <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-primary">{s.kicker}</p>
                <h3 className="mb-2 font-heading text-xl font-bold text-foreground">{s.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{s.body}</p>
              </div>
            ))}
          </div>
          <Keyboard pressed={pressed} onPress={onPress} />
          <p className="mt-6 text-center text-xs text-muted-foreground">Tap a key to play it.</p>
        </div>
      </section>
    );
  }

  return (
    <section ref={sectionRef} id="journey" className="relative h-[420vh] bg-background">
      <div className="sticky top-0 flex h-[100svh] flex-col items-center justify-center overflow-hidden px-4 pt-20 pb-8 sm:px-6">
        {/* ambient glow behind the keys */}
        <motion.div
          aria-hidden
          style={{ opacity: glowOpacity }}
          className="pointer-events-none absolute bottom-[-20%] left-1/2 h-[70vh] w-[120vw] -translate-x-1/2 rounded-[100%] bg-primary/15 blur-[90px]"
        />

        <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center">
          {/* stage copy */}
          <div className="mx-auto mb-8 min-h-[11rem] max-w-2xl text-center sm:mb-12 sm:min-h-[12rem]">
            <AnimatePresence mode="wait">
              <motion.div
                key={stage}
                initial={{ opacity: 0, y: 24, filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -24, filter: "blur(6px)" }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              >
                <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-primary">{stages[stage].kicker}</p>
                <h2 className="mb-4 font-heading text-3xl font-bold leading-tight text-foreground text-balance sm:text-4xl lg:text-5xl">
                  {stages[stage].title}
                </h2>
                <p className="mx-auto max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">{stages[stage].body}</p>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* the keyboard, tilting flat as you arrive */}
          <div style={{ perspective: "1100px" }}>
            <motion.div style={{ rotateX: tilt, scale: lift, transformOrigin: "50% 100%" }}>
              <Keyboard pressed={pressed} onPress={onPress} />
            </motion.div>
          </div>

          {/* progress + controls */}
          <div className="mt-8 flex items-center gap-4">
            <div className="flex flex-1 gap-1.5" aria-hidden>
              {stages.map((s, i) => (
                <StageBar
                  key={s.kicker}
                  progress={scrollYProgress}
                  from={0.08 + (i * 0.86) / stages.length}
                  to={0.08 + ((i + 1) * 0.86) / stages.length}
                />
              ))}
            </div>
            {soundButton}
          </div>
          <p className="mt-3 text-center text-[11px] uppercase tracking-widest text-muted-foreground/80">
            Scroll to play · Tap a key
          </p>
        </div>
      </div>
    </section>
  );
}

function StageBar({ progress, from, to }: { progress: MotionValue<number>; from: number; to: number }) {
  const scaleX = useTransform(progress, [from, to], [0, 1], { clamp: true });
  return (
    <div className="h-1 flex-1 overflow-hidden rounded-full bg-border">
      <motion.div className="h-full origin-left rounded-full bg-primary" style={{ scaleX }} />
    </div>
  );
}
