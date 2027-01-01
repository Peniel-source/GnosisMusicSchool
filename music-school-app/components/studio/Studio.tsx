"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import StringsBand from "@/components/story/StringsBand";
import { shapeFor } from "@/lib/strings/shape";
import SoundToggle from "@/components/forms/SoundToggle";
import type { StudioData } from "@/lib/portal/studio";
import { formatDate } from "@/lib/portal/format";
import { playNote } from "@/lib/sound";
import { cn } from "@/lib/utils";
import PracticeRoom, { type SavePractice } from "./PracticeRoom";
import Opening, { type OpeningHandle } from "./Opening";

/** The student's home: a small music studio made of their own lessons, practice and roadmap. */
export default function Studio({
  data,
  firstVisit,
  save,
  onSeen,
}: {
  data: StudioData;
  /** Build the studio piece by piece, then offer the tour. */
  firstVisit: boolean;
  save: SavePractice;
  /** Called once the opening has been watched or skipped. */
  onSeen: () => void;
}) {
  const [picked, setPicked] = useState("");
  const [playing, setPlaying] = useState(false);
  const [pluck, setPluck] = useState(0);
  const opening = useRef<OpeningHandle>(null);

  // The school can change the instruments while this page is open.
  const chosen = Math.max(0, data.instruments.findIndex((i) => i.slug === picked));
  const instrument = data.instruments[chosen];
  const minutes = data.week.reduce((n, d) => n + d.minutes, 0);
  const days = data.week.filter((d) => d.minutes > 0).length;
  const lesson = data.lessons[0];
  const ring = (note: number) => {
    playNote(note);
    setPluck((n) => n + 1);
  };

  return (
    <>
      <Opening ref={opening} name={data.firstName} auto={firstVisit} onSeen={onSeen}>
        {/* ── The stage ── */}
        <section data-card="stage" className="studio-card stage relative isolate min-h-[25rem] overflow-hidden p-6 sm:p-9 lg:col-span-8">
          <StringsBand shape={instrument ? shapeFor(instrument.label) : "wave"} pluck={pluck} className="-z-10" />
          <div className="flex h-full flex-col">
            <h1 className="max-w-[11ch] text-[clamp(2.4rem,4.2vw,3.6rem)] leading-[0.95] font-semibold tracking-[-0.035em]"><Greeting name={data.firstName} /></h1>
            <p className="mt-4 max-w-[34ch] leading-relaxed text-foreground/80">
              {lesson ? <>Your next lesson is {lesson.when}, {lesson.detail}.</> : "No lesson is booked yet. The school will add your next one here."}
            </p>
            <div className="mt-auto flex flex-wrap items-center gap-2.5 pt-8">
              {data.instruments.length > 1 && data.instruments.map((i, n) => (
                <button key={i.slug} type="button" aria-pressed={n === chosen} onClick={() => { setPicked(i.slug); ring(60 + n * 4); }}
                  className={cn("rounded-full border px-4 py-2 text-sm font-medium transition-colors", n === chosen ? "border-primary bg-primary text-primary-foreground" : "border-foreground/30 bg-background/50 hover:border-foreground")}>
                  {i.label}
                </button>
              ))}
              <SoundToggle className="bg-background/50" />
            </div>
          </div>
        </section>

        {/* ── This week on record ── */}
        <section data-card="record" className="studio-card flex flex-col items-center justify-between gap-5 p-6 text-center lg:col-span-4">
          <RecordPlayer days={days} minutes={minutes} spinning={playing} />
          <p className="max-w-[26ch] text-muted-foreground">
            {minutes ? <>You&apos;ve practised on <strong className="font-semibold text-foreground">{days} of the last 7 days</strong>.</> : "Put a record on: your first practice this week shows up here."}
          </p>
        </section>

        {/* ── The week as piano keys ── */}
        <section data-card="keys" className="studio-card flex flex-col p-6 lg:col-span-7">
          <h2 className="studio-title">Your week in keys</h2>
          <WeekKeys week={data.week} onPlay={ring} />
        </section>

        {/* ── Practice room ── */}
        <section data-card="practice" className="studio-card p-6 lg:col-span-5">
          <PracticeRoom instruments={data.instruments} save={save} playing={playing} onPlaying={(on) => { setPlaying(on); if (on) setPluck((n) => n + 1); }} />
        </section>

        {/* ── The roadmap as a score ── */}
        <section data-card="score" className="studio-card overflow-hidden p-6 lg:col-span-12">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <h2 className="studio-title">{instrument ? `${instrument.label} score` : "Your score"}</h2>
            <Link href="/portal/progress" className="font-medium text-primary hover:underline">Open my roadmap</Link>
          </div>
          {instrument ? <Score key={instrument.slug} instrument={instrument} /> : <p className="mt-4 text-muted-foreground">The school hasn&apos;t set your instrument yet. Once they do, every milestone becomes a note here.</p>}
        </section>

        {/* ── Setlist ── */}
        <section data-card="setlist" className="studio-card p-6 lg:col-span-7">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="studio-title">Setlist</h2>
            <Link href="/portal/lessons" className="font-medium text-primary hover:underline">All lessons</Link>
          </div>
          {data.lessons.length ? (
            <ol className="mt-4 divide-y divide-border">
              {data.lessons.map((l, i) => (
                <li key={l.id} className="flex items-baseline gap-5 py-3.5">
                  <span className="w-5 text-2xl font-semibold text-primary tabular-nums">{i + 1}</span>
                  <span><span className="block font-semibold">{l.when}</span><span className="text-sm text-muted-foreground">{l.detail}</span></span>
                </li>
              ))}
            </ol>
          ) : <p className="mt-4 text-muted-foreground">No lessons are booked yet. Call the school to set one up.</p>}
        </section>

        {/* ── Noticeboard ── */}
        <section data-card="notices" className="studio-card p-6 lg:col-span-5">
          <h2 className="studio-title">From the school</h2>
          {data.announcements.length ? (
            <ul className="mt-4 space-y-5">
              {data.announcements.map((a) => (
                <li key={a.id}>
                  <p className="font-semibold">{a.title}</p>
                  <p className="text-sm text-muted-foreground">{formatDate(a.created_at)}</p>
                  {a.body && <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-line text-foreground/80">{a.body}</p>}
                </li>
              ))}
            </ul>
          ) : <p className="mt-4 text-muted-foreground">Nothing new right now. Announcements from the school land here.</p>}
        </section>
      </Opening>

      <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium">
        <button type="button" onClick={() => opening.current?.tour()} className="text-primary hover:underline">Show me around</button>
        <button type="button" onClick={() => opening.current?.build()} className="text-muted-foreground hover:text-foreground">Play the opening again</button>
      </div>
    </>
  );
}

function Greeting({ name }: { name: string }) {
  // The hour is the student's own, so it is filled in on their device.
  const [words, setWords] = useState("Welcome");
  useEffect(() => {
    const hour = new Date().getHours();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the server can't know the visitor's clock
    setWords(hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening");
  }, []);
  return <>{words}, {name}</>;
}

/** One groove for each day practised; the arm moves in as the week fills up. */
function RecordPlayer({ days, minutes, spinning }: { days: number; minutes: number; spinning: boolean }) {
  return (
    <div className="relative w-full max-w-[17rem]" role="img" aria-label={`${minutes} minutes practised in the last 7 days`}>
      <svg viewBox="0 0 240 220" className="w-full overflow-visible">
        <g className="record" data-spinning={spinning || undefined}>
          <circle cx="108" cy="110" r="104" fill="#061c1f" />
          {Array.from({ length: 7 }, (_, i) => (
            <circle key={i} cx="108" cy="110" r={96 - i * 7.5} fill="none" stroke={i < days ? "#45ddcd" : "#ffffff"} strokeOpacity={i < days ? 0.95 : 0.13} strokeWidth={i < days ? 2.5 : 1} />
          ))}
          <path d="M108 14a96 96 0 0 1 68 28L140 78a46 46 0 0 0-32-13Z" fill="#fff" opacity="0.07" />
          <path d="M108 206a96 96 0 0 1-68-28l36-36a46 46 0 0 0 32 13Z" fill="#fff" opacity="0.07" />
        </g>
        <circle cx="108" cy="110" r="42" fill="var(--brass)" />
        <text x="108" y="116" textAnchor="middle" fontSize="34" fontWeight="650" fill="var(--brass-foreground)" letterSpacing="-1">{minutes}</text>
        <text x="108" y="133" textAnchor="middle" fontSize="12" fill="var(--brass-foreground)">minutes</text>
        <g className="record-arm" style={{ transform: `rotate(${days ? 10 + days * 2.6 : 0}deg)` }}>
          <path d="M224 22v92l-16 40" fill="none" stroke="var(--foreground)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="m212 146-9 20" stroke="var(--primary)" strokeWidth="9" strokeLinecap="round" />
          <circle cx="224" cy="22" r="11" fill="var(--surface-2)" stroke="var(--foreground)" strokeWidth="3" />
        </g>
      </svg>
    </div>
  );
}

const SCALE = [60, 62, 64, 65, 67, 69, 71];

/** Seven white keys, one a day. Days with practice are held down. */
function WeekKeys({ week, onPlay }: { week: StudioData["week"]; onPlay: (note: number) => void }) {
  return (
    <div className="mt-4 flex flex-1 flex-col">
      <div className="relative flex min-h-48 flex-1 gap-1 overflow-hidden rounded-xl bg-[#061c1f] p-1.5 pt-3">
        {week.map((d, i) => (
          <button
            key={d.date}
            type="button"
            onClick={() => onPlay(SCALE[i])}
            aria-label={`${formatDate(d.date)}: ${d.minutes ? `${d.minutes} minutes` : "no practice"}`}
            style={{ "--i": i } as React.CSSProperties}
            className={cn("studio-key relative flex flex-1 origin-top flex-col items-center justify-end rounded-b-lg pb-3 text-[#0a2a2e]", d.minutes ? "bg-[#bdf3ec]" : "bg-[#f6fbfb]")}
          >
            {d.minutes > 0 && <><span className="mb-2 h-2.5 w-2.5 rounded-full bg-[#0b7875]" /><span className="text-lg leading-none font-semibold tabular-nums">{d.minutes}</span><span className="text-xs">min</span></>}
          </button>
        ))}
        {[1, 2, 4, 5, 6].map((n) => (
          <span key={n} aria-hidden className="pointer-events-none absolute top-3 h-[52%] w-[7.5%] -translate-x-1/2 rounded-b-md bg-[#0a2a2e] shadow-[0_3px_0_#041618]" style={{ left: `calc(0.375rem + (100% - 0.75rem) * ${n / 7})` }} />
        ))}
      </div>
      <div aria-hidden className="mt-2 flex px-1.5 text-sm text-muted-foreground">
        {week.map((d, i) => <span key={d.date} className={cn("flex-1 text-center", i === 6 && "font-semibold text-foreground")}>{i === 6 ? "Today" : d.day}</span>)}
      </div>
    </div>
  );
}

/** Every milestone is a note, every phase a bar. Finished notes are filled in; the next one is brass. */
function Score({ instrument }: { instrument: StudioData["instruments"][number] }) {
  const notes = instrument.phases.flatMap((p) => p.milestones);
  const nextNote = notes.find((m) => !m.done);
  return (
    <>
      <p className="mt-1 text-muted-foreground">
        {instrument.next
          ? <>{instrument.done} of {instrument.total} notes played. Next: <strong className="font-semibold text-foreground">{instrument.next}</strong></>
          : <>All {instrument.total} notes played. Ask your instructor what comes next.</>}
      </p>
      <div className="-mx-6 mt-6 overflow-x-auto px-6 pb-1 [scrollbar-width:thin]">
        <ol className="flex min-w-[44rem]">
          {instrument.phases.map((phase) => (
            <li key={phase.number} className="relative" style={{ flexGrow: phase.milestones.length + 1, flexBasis: 0 }}>
              <div className="score-bar relative h-28 border-r-2 border-foreground/40">
                <ol className="flex h-full items-stretch justify-around px-3">
                  {phase.milestones.map((m, i) => {
                    const next = m === nextNote;
                    const step = [1, 3, 5, 4, 6, 7, 5, 8][(i + phase.number) % 8];
                    return (
                      <li key={m.title} className="group relative w-7" style={{ "--i": notes.indexOf(m) } as React.CSSProperties}>
                        <Link href="/portal/progress" aria-label={`${m.title}: ${m.done ? "done" : next ? "next" : "to come"}`} className="score-note absolute left-1/2 -ml-2.5 h-4 w-5" style={{ bottom: `${22 + step * 6}px` }}>
                          <span className={cn("absolute inset-0 -rotate-[20deg] rounded-[50%] border-[2.5px]", m.done ? "border-primary bg-primary" : next ? "border-brass bg-brass" : "border-foreground/45 bg-surface")} />
                          <span className={cn("absolute right-0 bottom-2 h-9 w-[2.5px]", m.done ? "bg-primary" : next ? "bg-brass" : "bg-foreground/45")} />
                        </Link>
                      </li>
                    );
                  })}
                </ol>
              </div>
              <p className="mt-2 px-1 text-sm"><span className="font-medium">{phase.name}</span> <span className="text-muted-foreground">{phase.milestones.filter((m) => m.done).length}/{phase.milestones.length}</span></p>
            </li>
          ))}
        </ol>
      </div>
    </>
  );
}
