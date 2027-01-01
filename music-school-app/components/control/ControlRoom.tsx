"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Search } from "lucide-react";
import StringsBand from "@/components/story/StringsBand";
import type { ControlData } from "@/lib/portal/control";
import type { LessonStatus } from "@/lib/portal/types";
import { cn } from "@/lib/utils";
import Arrangement from "./Arrangement";
import Palette, { openPalette } from "./Palette";

export type MarkLesson = (id: string, status: LessonStatus) => Promise<void>;
export type HandleForm = (id: string, status: "new" | "handled") => Promise<void>;

const hours = (minutes: number) => (minutes < 60 ? `${minutes} min` : `${(minutes / 60).toFixed(minutes % 60 ? 1 : 0)} h`);
const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** The admin home, laid out like the control room of a recording studio. */
export default function ControlRoom({ data, mark, handle }: { data: ControlData; mark: MarkLesson; handle: HandleForm }) {
  const today = data.lessons.filter((l) => l.date === data.days[1].date).length;
  const { attended, absent } = data.attendance;
  const jobs = [
    data.forms.length && `${count(data.forms.length, "message")} to answer`,
    data.unmarked.length && `${count(data.unmarked.length, "lesson")} to mark`,
    data.edits.length && `${count(data.edits.length, "profile")} to approve`,
  ].filter(Boolean);
  const hour = new Date(data.now).getUTCHours();

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* ── Master section ── */}
      <section className="stage relative isolate overflow-hidden rounded-3xl p-6 sm:p-9 lg:col-span-12">
        <StringsBand shape="string" at={-0.91} className="-z-10" />
        <div className="grid grid-cols-1 items-end gap-10 xl:grid-cols-[1.25fr_1fr]">
          <div>
            <h1 className="max-w-[16ch] text-[clamp(2.4rem,4.8vw,4.4rem)] leading-[0.97] font-semibold tracking-[-0.035em] text-balance">
              {hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"}, {data.name}
            </h1>
            <p className="mt-4 max-w-[46ch] text-lg leading-relaxed text-foreground/85">
              {today ? `${count(today, "lesson")} today` : "No lessons today"}
              {jobs.length ? `, with ${jobs.length > 2 ? `${jobs.slice(0, -1).join(", ")} and ${jobs.at(-1)}` : jobs.join(" and ")}.` : ", and nothing is waiting for you."}
            </p>
            <div className="mt-7 flex flex-wrap gap-2.5">
              <Link href="/admin/lessons" className="rounded-full bg-brass px-6 py-3 font-semibold text-brass-foreground transition-colors hover:bg-brass-light">Schedule a lesson</Link>
              <Link href="/admin/students#add" className="rounded-full border border-foreground/35 bg-background/50 px-5 py-3 font-medium transition-colors hover:border-foreground">Add a student</Link>
              <Link href="/admin/announcements" className="rounded-full border border-foreground/35 bg-background/50 px-5 py-3 font-medium transition-colors hover:border-foreground">Post an announcement</Link>
              <button type="button" onClick={openPalette} className="inline-flex items-center gap-2 rounded-full border border-foreground/35 bg-background/50 px-5 py-3 font-medium transition-colors hover:border-foreground">
                <Search className="h-4 w-4" /> Find <kbd className="hidden rounded border border-foreground/30 px-1.5 text-xs text-foreground/75 sm:inline">Ctrl K</kbd>
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Meter label="Attendance" value={attended + absent ? (attended / (attended + absent)) * 100 : null} note={attended + absent ? `${attended} of ${count(attended + absent, "marked lesson")}, 28 days` : "No lessons marked in 28 days"} />
            <Meter label="Students practising" value={data.students.length ? (data.practised / data.students.length) * 100 : null} note={data.students.length ? `${data.practised} of ${count(data.students.length, "student")}, 7 days` : "No students yet"} />
          </div>
        </div>
      </section>

      <Arrangement data={data} mark={mark} />

      <Queue data={data} mark={mark} handle={handle} />
      <Desk channels={data.channels} />
      <Pulse practice={data.practice} />
      <Palette students={data.students} />
    </div>
  );
}

/** A needle meter, 0 to 100 per cent. */
function Meter({ label, value, note }: { label: string; value: number | null; note: string }) {
  const v = Math.round(value ?? 0);
  const spot = (at: number, r: number) => {
    const a = ((-52 + at * 1.04) * Math.PI) / 180;
    return [100 + Math.sin(a) * r, 104 - Math.cos(a) * r].map((n) => n.toFixed(1));
  };
  return (
    <figure className="rounded-2xl bg-[#f6fbfb] p-4 text-[#0a2a2e] sm:p-5">
      <svg viewBox="0 0 200 108" role="img" aria-label={value === null ? `${label}: no data yet` : `${label}: ${v} per cent`} className="w-full">
        <path d={`M${spot(0, 82)} A82 82 0 0 1 ${spot(100, 82)}`} fill="none" stroke="#0b7875" strokeWidth="2" />
        {Array.from({ length: 11 }, (_, i) => {
          const [x1, y1] = spot(i * 10, 82), [x2, y2] = spot(i * 10, i % 5 ? 76 : 71);
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#0b7875" strokeWidth={i % 5 ? 1.2 : 2.2} />;
        })}
        {[0, 50, 100].map((n) => { const [x, y] = spot(n, 93); return <text key={n} x={x} y={Number(y) + 2} textAnchor="middle" fontSize="9.5" fill="#0a2a2e">{n}</text>; })}
        {value !== null && <path className="needle" d="M100 104V30" stroke="#0a2a2e" strokeWidth="2.4" strokeLinecap="round" style={{ "--v": v } as React.CSSProperties} />}
        <path d="M84 108a16 16 0 0 1 32 0Z" fill="#0a2a2e" />
      </svg>
      <figcaption className="mt-3">
        <span className="block text-3xl leading-none font-semibold tabular-nums">{value === null ? "–" : `${v}%`}</span><span className="mt-1.5 block font-semibold">{label}</span>
        <span className="mt-0.5 block text-sm text-[#0a2a2e]/75">{note}</span>
      </figcaption>
    </figure>
  );
}

/** What is waiting for someone at the school. */
function Queue({ data, mark, handle }: { data: ControlData; mark: MarkLesson; handle: HandleForm }) {
  const [gone, setGone] = useState<string[]>([]);
  const away = (id: string, work: () => Promise<void>) => async () => {
    setGone((g) => [...g, id]);
    try {
      await work();
    } catch {
      setGone((g) => g.filter((x) => x !== id));
    }
  };
  const forms = data.forms.filter((f) => !gone.includes(f.id)).slice(0, 4);
  const lessons = data.unmarked.filter((l) => !gone.includes(l.id)).slice(0, 4);
  const small = "rounded-full border border-border px-3 py-1.5 text-sm font-medium transition-colors hover:border-primary hover:text-primary";

  return (
    <section className="studio-card p-6 lg:col-span-6">
      <h2 className="studio-title">Needs you</h2>
      {!forms.length && !lessons.length && !data.quiet.length && !data.unbooked.length && !data.unassigned.length && !data.edits.length && !data.formsError && (
        <p className="mt-5 flex items-center gap-2 text-muted-foreground"><Check className="h-5 w-5 text-primary" /> Everyone has been answered and every lesson is marked.</p>
      )}
      {data.formsError && <p className="mt-4 text-sm text-muted-foreground">{data.formsError}</p>}
      <ul className="mt-3 divide-y divide-border">
        {forms.map((f) => (
          <li key={f.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
            <span className="min-w-0"><span className="block font-semibold">{f.summary || f.kind}</span><span className="text-sm text-muted-foreground">{f.kind}, {f.when}</span></span>
            <span className="flex gap-2">
              {f.addHref && <Link href={f.addHref} className={small}>Add student</Link>}
              <button type="button" onClick={away(f.id, () => handle(f.id, "handled"))} className={small}>Handled</button>
            </span>
          </li>
        ))}
        {data.edits.map((e) => (
          <li key={e.slug} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
            <span><span className="block font-semibold">{e.name}</span><span className="text-sm text-muted-foreground">Wants to change their public profile</span></span>
            <Link href={`/admin/instructors/${e.slug}`} className={small}>Look at it</Link>
          </li>
        ))}
        {lessons.map((l) => (
          <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
            <span><Link href={`/admin/students/${l.studentId}`} className="block font-semibold hover:text-primary">{l.student}</Link><span className="text-sm text-muted-foreground">{[l.instrument, l.when].filter(Boolean).join(", ")}</span></span>
            <span className="flex gap-2">
              <button type="button" onClick={away(l.id, () => mark(l.id, "attended"))} className={small}>Present</button>
              <button type="button" onClick={away(l.id, () => mark(l.id, "absent"))} className={small}>Absent</button>
            </span>
          </li>
        ))}
        <People title="An instrument without an instructor" people={data.unassigned} />
        <People title="No lesson booked" people={data.unbooked} />
        <People title="No practice in two weeks" people={data.quiet} />
      </ul>
      {(data.forms.length > 4 || data.unmarked.length > 4) && (
        <p className="mt-3 flex gap-5 text-sm font-medium text-primary">
          {data.forms.length > 4 && <Link href="/admin/forms" className="hover:underline">All {data.forms.length} messages</Link>}
          {data.unmarked.length > 4 && <Link href="/admin/lessons?range=past" className="hover:underline">All unmarked lessons</Link>}
        </p>
      )}
    </section>
  );
}

function People({ title, people }: { title: string; people: { id: string; name: string }[] }) {
  if (!people.length) return null;
  return (
    <li className="py-3.5">
      <p className="text-sm text-muted-foreground">{title}</p>
      <p className="mt-1 leading-relaxed">
        {people.slice(0, 6).map((p, i) => <span key={p.id}>{i > 0 && ", "}<Link href={`/admin/students/${p.id}`} className="font-medium hover:text-primary hover:underline">{p.name}</Link></span>)}
        {people.length > 6 && <span className="text-muted-foreground"> and {people.length - 6} more</span>}
      </p>
    </li>
  );
}

const LEDS = 16;

/** One channel per instrument. The lights show how much its students practised this week. */
function Desk({ channels }: { channels: ControlData["channels"] }) {
  const top = Math.max(1, ...channels.map((c) => c.minutes));
  return (
    <section className="studio-card flex flex-col p-6 lg:col-span-6">
      <h2 className="studio-title">The desk</h2>
      <p className="mt-1 text-muted-foreground">Practice on each instrument over the last 7 days</p>
      {channels.length ? (
        <ul className="stage mt-5 flex flex-1 gap-1.5 overflow-x-auto rounded-2xl p-3 [scrollbar-width:thin]">
          {channels.map((c) => {
            const lit = c.minutes ? Math.max(1, Math.round((c.minutes / top) * LEDS)) : 0;
            return (
              <li key={c.slug} className="flex min-w-[4.7rem] flex-1 flex-col items-center rounded-xl bg-card px-1 pt-4 pb-3 text-center">
                <span className="text-lg font-semibold tabular-nums">{hours(c.minutes)}</span>
                <span aria-hidden className="mt-3 flex min-h-44 w-9 flex-1 flex-col-reverse gap-[3px]">
                  {Array.from({ length: LEDS }, (_, i) => <span key={i} style={{ "--i": i } as React.CSSProperties} className={cn("flex-1 rounded-[3px]", i < lit ? "led bg-primary" : "bg-foreground/10")} />)}
                </span>
                <span className="mt-3 flex min-h-9 items-center text-sm leading-tight font-medium">{c.label}</span>
                <span className="mt-1 text-xs leading-snug text-muted-foreground">{count(c.students, "student")}<br />{count(c.lessons, "lesson")} ahead</span>
              </li>
            );
          })}
        </ul>
      ) : <p className="mt-5 text-muted-foreground">Channels appear when students have an instrument set.</p>}
    </section>
  );
}

/** Four weeks of practice as a waveform. */
function Pulse({ practice }: { practice: ControlData["practice"] }) {
  const [at, setAt] = useState<number | null>(null);
  const top = Math.max(1, ...practice.map((d) => d.minutes));
  const total = practice.reduce((n, d) => n + d.minutes, 0);
  const d = at === null ? null : practice[at];
  return (
    <section className="studio-card p-6 lg:col-span-12">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="studio-title">Four weeks of practice</h2>
        <p aria-live="polite" className="text-muted-foreground tabular-nums">
          {d ? <><strong className="font-semibold text-foreground">{hours(d.minutes)}</strong> by {count(d.students, "student")}, {d.label}</> : <><strong className="font-semibold text-foreground">{hours(total)}</strong> logged in 28 days</>}
        </p>
      </div>
      <div className="mt-5 flex h-40 items-center" onPointerLeave={() => setAt(null)}>
        {practice.map((day, i) => (
          <button
            key={day.date}
            type="button"
            aria-label={`${day.label}: ${hours(day.minutes)} by ${count(day.students, "student")}`}
            onPointerEnter={() => setAt(i)}
            onFocus={() => setAt(i)}
            onBlur={() => setAt(null)}
            className="group flex h-full flex-1 items-center justify-center rounded-md outline-offset-0 focus-visible:outline-2 focus-visible:outline-primary"
          >
            <span style={{ height: `${Math.max(2.5, (day.minutes / top) * 100)}%`, "--i": i } as React.CSSProperties} className={cn("pulse-bar w-[calc(100%-2px)] max-w-3.5 rounded-full transition-opacity", day.minutes ? "bg-primary" : "bg-foreground/20", at !== null && at !== i && "opacity-40")} />
          </button>
        ))}
      </div>
      <p aria-hidden className="mt-2 flex justify-between text-sm text-muted-foreground"><span>{practice[0].label}</span><span>Today</span></p>
    </section>
  );
}
