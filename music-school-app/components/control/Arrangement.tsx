"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, X } from "lucide-react";
import StatusButtons from "@/components/portal/StatusButtons";
import type { ControlData, ControlLesson } from "@/lib/portal/control";
import { cn } from "@/lib/utils";
import type { MarkLesson } from "./ControlRoom";

/** Sessions run for two hours. */
const LENGTH = 120;
const clock = (m: number) => `${Math.floor(m / 60) % 12 || 12}${m % 60 ? `:${String(m % 60).padStart(2, "0")}` : ""}${m < 720 ? "am" : "pm"}`;

/** Lessons that overlap get their own rows, like takes on a track. */
function rows(lessons: ControlLesson[]) {
  const out: ControlLesson[][] = [];
  for (const l of lessons) {
    const row = out.find((r) => r[r.length - 1].start + LENGTH <= l.start);
    if (row) row.push(l);
    else out.push([l]);
  }
  return out;
}

/** A day of lessons laid out like a recording session: a track per instructor, a clip per lesson. */
export default function Arrangement({ data, mark }: { data: ControlData; mark: MarkLesson }) {
  const [day, setDay] = useState(data.days[1].date);
  const [chosen, setChosen] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date(data.now));
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 20000);
    return () => clearInterval(timer);
  }, []);

  const lessons = data.lessons.filter((l) => l.date === day);
  const tracks = [...new Set(lessons.map((l) => l.instructor))].sort().map((name) => ({ name, rows: rows(lessons.filter((l) => l.instructor === name)) }));
  const first = Math.min(9, ...lessons.map((l) => Math.floor(l.start / 60))) * 60;
  const last = Math.max(20, ...lessons.map((l) => Math.ceil((l.start + LENGTH) / 60))) * 60;
  const place = (m: number) => ((m - first) / (last - first)) * 100;
  const marks = Array.from({ length: (last - first) / 60 + 1 }, (_, i) => first + i * 60);
  const minute = now.getUTCHours() * 60 + now.getUTCMinutes();
  const live = day === now.toISOString().slice(0, 10) && minute >= first && minute <= last;
  const open = lessons.find((l) => l.id === chosen);

  return (
    <section className="stage overflow-hidden rounded-3xl p-5 sm:p-6 lg:col-span-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="studio-title">The session</h2>
        <div className="flex max-w-full gap-1.5 overflow-x-auto [scrollbar-width:none]">
          {data.days.map((d) => {
            const n = data.lessons.filter((l) => l.date === d.date).length;
            return (
              <button key={d.date} type="button" aria-pressed={d.date === day} onClick={() => { setDay(d.date); setChosen(null); }}
                className={cn("shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors", d.date === day ? "bg-primary text-primary-foreground" : "bg-card text-foreground/80 hover:text-foreground")}>
                {d.label} <span className="tabular-nums opacity-75">{n}</span>
              </button>
            );
          })}
        </div>
      </div>

      {tracks.length ? (
        <div className="mt-5 overflow-x-auto pb-2 [scrollbar-width:thin]">
          <div className="min-w-[52rem] pr-5">
            <div aria-hidden className="ml-36 flex justify-between text-xs text-muted-foreground tabular-nums">
              {marks.map((m) => <span key={m} className="w-0 text-center whitespace-nowrap"><span className="-ml-4 inline-block w-8">{clock(m)}</span></span>)}
            </div>
            <div className="relative mt-2">
              {tracks.map((t) => (
                <div key={t.name} className="flex border-t border-foreground/12">
                  <p className="w-36 shrink-0 py-3 pr-3 text-sm leading-tight font-medium">{t.name}</p>
                  <div className="flex-1 space-y-1 py-1.5" style={{ backgroundImage: "linear-gradient(90deg, color-mix(in srgb, var(--foreground) 9%, transparent) 1px, transparent 1px)", backgroundSize: `${100 / (marks.length - 1)}% 100%` }}>
                    {t.rows.map((row, r) => (
                      <div key={r} className="relative h-14">
                        {row.map((l) => (
                          <button
                            key={`${day}${l.id}`}
                            type="button"
                            aria-pressed={l.id === chosen}
                            aria-label={`${l.student}, ${l.instrument}, ${clock(l.start)}, ${l.status}`}
                            onClick={() => setChosen(l.id === chosen ? null : l.id)}
                            style={{ left: `${place(l.start)}%`, width: `calc(${(LENGTH / (last - first)) * 100}% - 3px)`, "--i": lessons.indexOf(l) } as React.CSSProperties}
                            className={cn(
                              "clip absolute inset-y-0 overflow-hidden rounded-lg border px-2.5 text-left transition-[background-color,border-color]",
                              l.status === "attended" ? "border-transparent bg-primary text-primary-foreground" : l.status === "absent" ? "border-foreground/35 border-dashed bg-transparent text-foreground/75" : "border-primary/50 bg-primary/20 hover:bg-primary/30",
                              l.id === chosen && "outline-2 outline-offset-2 outline-brass"
                            )}
                          >
                            <Wave seed={l.id} />
                            <span className="relative flex items-center gap-1 truncate text-sm font-semibold">
                              {l.status === "attended" && <Check className="h-3.5 w-3.5 shrink-0" />}{l.status === "absent" && <X className="h-3.5 w-3.5 shrink-0" />}{l.student}
                            </span>
                            <span className="relative block truncate text-xs opacity-85">{l.status === "absent" ? "Absent" : l.instrument || l.location}</span>
                          </button>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              {live && (
                <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 left-36">
                  <div className="absolute inset-y-0 w-0.5 bg-brass transition-[left] duration-1000" style={{ left: `${place(minute)}%` }}>
                    <span className="absolute -top-1.5 -left-[5px] h-3 w-3 rounded-full bg-brass" />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <p className="mt-6 pb-2 text-muted-foreground">
          Nothing is booked for this day. <Link href="/admin/lessons" className="font-medium text-primary hover:underline">Schedule a lesson</Link>
        </p>
      )}

      {open && (
        <div className="studio-words mt-3 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-card p-4">
          <p>
            <Link href={`/admin/students/${open.studentId}`} className="text-lg font-semibold hover:text-primary">{open.student}</Link>
            <span className="block text-sm text-muted-foreground">{[open.instrument, open.instructor, open.location, open.when].filter(Boolean).join(", ")}</span>
          </p>
          <StatusButtons status={open.status} onChange={(status) => mark(open.id, status)} />
        </div>
      )}
    </section>
  );
}

/** A faint waveform, drawn from the lesson's id so each clip looks like its own take. */
function Wave({ seed }: { seed: string }) {
  const bars = Array.from({ length: 30 }, (_, i) => {
    const c = seed.charCodeAt(i % seed.length) * (i + 3);
    return Math.round(5 + ((c * 37) % 23) * (0.4 + 0.6 * Math.sin((i / 29) * Math.PI)));
  });
  return (
    <svg aria-hidden viewBox="0 0 120 36" preserveAspectRatio="none" className="absolute inset-0 h-full w-full opacity-15">
      {bars.map((h, i) => <rect key={i} x={i * 4 + 1} y={18 - h / 2} width="2" height={h} fill="currentColor" />)}
    </svg>
  );
}
