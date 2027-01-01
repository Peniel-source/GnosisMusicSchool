import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import ActionForm from "@/components/portal/ActionForm";
import DeleteButton from "@/components/portal/DeleteButton";
import LessonForm from "@/components/portal/LessonForm";
import LessonRow, { type LessonWithStudent } from "@/components/portal/LessonRow";
import { Card, Empty, Field, inputClass } from "@/components/portal/ui";
import { requireInstructor } from "@/lib/portal/auth";
import { formatClock, formatSlot, todayInGhana, WEEKDAYS } from "@/lib/portal/format";
import { listSlots } from "@/lib/portal/people";
import { roadmapLabel } from "@/lib/portal/progress";
import { getPupils, lessonChoices, withNames } from "@/lib/portal/teaching";
import { getSettings } from "@/lib/settings-server";
import { cn } from "@/lib/utils";
import { addSlot, removeSlot } from "../actions";

const DAY = 86400000;
const SESSION = 120;
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Lessons at the same time sit side by side. */
function lanes(lessons: { start: number }[]) {
  const ends: number[] = [];
  const lane = lessons.map((l) => {
    let n = ends.findIndex((e) => e <= l.start);
    if (n < 0) n = ends.length;
    ends[n] = l.start + SESSION;
    return n;
  });
  return { lane, count: Math.max(1, ends.length) };
}

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ week?: string }> }) {
  const { supabase, profile, slug } = await requireInstructor();
  if (!slug) return null;
  const { week } = await searchParams;
  const today = todayInGhana();
  const asked = new Date(`${/^\d{4}-\d{2}-\d{2}$/.test(week ?? "") ? week : today}T00:00:00Z`).getTime() || new Date(`${today}T00:00:00Z`).getTime();
  // Weeks start on Monday.
  const monday = asked - ((new Date(asked).getUTCDay() + 6) % 7) * DAY;
  const [pupils, slots, settings, { data }] = await Promise.all([
    getPupils(supabase, slug),
    listSlots(supabase, slug),
    getSettings(),
    supabase.from("lessons").select("*, student:profiles(full_name)").eq("instructor", slug).gte("starts_at", `${iso(monday)}T00:00:00Z`).lt("starts_at", `${iso(monday + 7 * DAY)}T00:00:00Z`).order("starts_at"),
  ]);
  const lessons = (await withNames((data ?? []) as LessonWithStudent[])).map((l) => {
    const at = new Date(l.starts_at);
    return { ...l, date: l.starts_at.slice(0, 10), start: at.getUTCHours() * 60 + at.getUTCMinutes() };
  });
  const shown = lessons.filter((l) => l.status !== "cancelled");
  const from = Math.floor(Math.min(540, ...shown.map((l) => l.start), ...slots.map((s) => s.starts)) / 60) * 60;
  const to = Math.ceil(Math.max(1080, ...shown.map((l) => l.start + SESSION), ...slots.map((s) => s.ends)) / 60) * 60;
  const place = (start: number, end: number) => ({ top: `${((start - from) / (to - from)) * 100}%`, height: `${((Math.min(end, to) - start) / (to - from)) * 100}%` });
  const days = Array.from({ length: 7 }, (_, i) => monday + i * DAY);
  const canBook = settings.switches.instructorsCanBook || profile.role === "admin";
  const nav = "inline-flex h-11 items-center justify-center rounded-full border border-border px-4 font-medium transition-colors hover:border-primary";

  return (
    <div className="space-y-6">
      <section className="studio-card p-5 sm:p-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <h2 className="studio-title">{new Date(monday).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" })} to {new Date(monday + 6 * DAY).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" })}</h2>
          <div className="flex gap-2">
            <Link href={`/teach/calendar?week=${iso(monday - 7 * DAY)}`} aria-label="Week before" className={nav}><ChevronLeft className="h-5 w-5" /></Link>
            <Link href="/teach/calendar" className={nav}>This week</Link>
            <Link href={`/teach/calendar?week=${iso(monday + 7 * DAY)}`} aria-label="Week after" className={nav}><ChevronRight className="h-5 w-5" /></Link>
          </div>
        </div>

        <div className="hidden md:grid md:grid-cols-[3.2rem_repeat(7,1fr)]">
          <span />
          {days.map((d) => (
            <p key={d} className={cn("pb-3 text-center text-sm", iso(d) === today ? "font-semibold text-primary" : "text-muted-foreground")}>
              {WEEKDAYS[new Date(d).getUTCDay()].slice(0, 3)}<span className="block text-2xl font-semibold tracking-tight text-foreground tabular-nums">{new Date(d).getUTCDate()}</span>
            </p>
          ))}
          <div className="relative" style={{ height: `${((to - from) / 60) * 3.4}rem` }}>
            {Array.from({ length: (to - from) / 60 + 1 }, (_, i) => <span key={i} style={{ top: `${(i / ((to - from) / 60)) * 100}%` }} className="absolute right-2 -translate-y-1/2 text-xs text-muted-foreground tabular-nums">{formatClock(from + i * 60)}</span>)}
          </div>
          {days.map((d) => {
            const own = shown.filter((l) => l.date === iso(d));
            const { lane, count } = lanes(own);
            return (
              <div key={d} className="relative border-l border-border last:border-r" style={{ backgroundImage: "linear-gradient(to bottom, var(--border) 1px, transparent 1px)", backgroundSize: `100% ${100 / ((to - from) / 60)}%` }}>
                {slots.filter((s) => s.weekday === new Date(d).getUTCDay()).map((s) => <div key={s.id} title={`Free ${formatSlot(s)}`} style={place(s.starts, s.ends)} className="absolute inset-x-0 bg-primary/12" />)}
                {own.map((l, i) => (
                  <Link key={l.id} href={`/teach/students/${l.student_id}`} style={{ ...place(l.start, l.start + SESSION), left: `calc(${(lane[i] / count) * 100}% + 2px)`, width: `calc(${100 / count}% - 4px)` }}
                    className={cn("absolute overflow-hidden rounded-lg border p-2 text-xs leading-tight transition-colors", l.status === "scheduled" ? "border-primary bg-primary text-primary-foreground hover:bg-primary/90" : "border-border bg-surface text-muted-foreground hover:text-foreground")}>
                    <strong className="block truncate text-sm font-semibold">{l.student?.full_name || "Former student"}</strong>
                    {formatClock(l.start)}{l.instrument && <span className="block truncate">{roadmapLabel(l.instrument)}</span>}
                    {l.status !== "scheduled" && <span className="block">{l.status === "attended" ? "Present" : "Absent"}</span>}
                  </Link>
                ))}
              </div>
            );
          })}
        </div>
        <p className="mt-4 hidden text-sm text-muted-foreground md:block"><span className="mr-2 inline-block h-3 w-5 rounded-sm bg-primary/20 align-middle" />Your free hours</p>

        <div className="mt-2 md:mt-8 md:border-t md:border-border md:pt-4">
          {lessons.length ? <ul className="divide-y divide-border">{lessons.map((l) => <LessonRow key={l.id} base="/teach" lesson={l} />)}</ul> : <Empty>No lessons this week.</Empty>}
        </div>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card title="Book a lesson">
          {!canBook ? <Empty>The school is booking lessons itself at the moment.</Empty> : pupils.length ? <LessonForm mine={lessonChoices(pupils)} /> : <Empty>You can book once the school has assigned you a student.</Empty>}
        </Card>
        <Card title="Hours you're free, every week">
          <p className="-mt-2 mb-4 text-sm text-muted-foreground">The school sees these when it books for you.</p>
          {slots.length > 0 && (
            <ul className="mb-5 divide-y divide-border border-y border-border">
              {[...slots].sort((a, b) => ((a.weekday + 6) % 7) - ((b.weekday + 6) % 7)).map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 py-2.5"><span><strong className="font-semibold">{WEEKDAYS[s.weekday]}</strong>, {formatSlot(s)}</span><DeleteButton action={removeSlot.bind(null, s.id)} label={`Remove ${WEEKDAYS[s.weekday]} ${formatSlot(s)}`} /></li>
              ))}
            </ul>
          )}
          <ActionForm action={addSlot} submitLabel="Add these hours">
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Day"><select name="weekday" defaultValue="6" className={inputClass}>{[1, 2, 3, 4, 5, 6, 0].map((d) => <option key={d} value={d}>{WEEKDAYS[d]}</option>)}</select></Field>
              <Field label="From"><input type="time" name="starts" required defaultValue="10:00" step={900} className={inputClass} /></Field>
              <Field label="To"><input type="time" name="ends" required defaultValue="18:00" step={900} className={inputClass} /></Field>
            </div>
          </ActionForm>
        </Card>
      </div>
    </div>
  );
}
