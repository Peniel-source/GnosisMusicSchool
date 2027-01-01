"use client";

import { useOptimistic, useTransition } from "react";
import Link from "next/link";
import { Check, X } from "lucide-react";
import ActionForm from "@/components/portal/ActionForm";
import { inputClass } from "@/components/portal/ui";
import { setLessonStatus, updateLesson } from "@/lib/portal/staff-actions";
import type { LessonStatus } from "@/lib/portal/types";
import { cn } from "@/lib/utils";

export interface RunningLesson {
  id: string;
  /** For the form, as the value of a datetime-local input. */
  local: string;
  time: string;
  /** Shown over the time when it isn't today. */
  day?: string;
  studentId: string;
  student: string;
  instrument: string;
  location: string;
  status: LessonStatus;
  notes: string;
  /** What to pick up, e.g. the next milestone. */
  next: string | null;
  practised: string;
  /** What was written after the lesson before. */
  last: string | null;
  now: boolean;
}

/** The day's lessons in order: who, what to pick up, and attendance in one tap. */
export default function RunningOrder({ lessons }: { lessons: RunningLesson[] }) {
  return <ol className="divide-y divide-border">{lessons.map((l) => <Item key={l.id} lesson={l} />)}</ol>;
}

function Item({ lesson: l }: { lesson: RunningLesson }) {
  const [status, setStatus] = useOptimistic(l.status);
  const [, start] = useTransition();
  const mark = (to: LessonStatus) => start(async () => {
    const next = status === to ? "scheduled" : to;
    setStatus(next);
    await setLessonStatus(l.id, next);
  });
  const marked = status === "attended" || status === "absent";
  const key = "inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl border px-5 font-semibold transition-[background-color,border-color,transform] active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:flex-none";

  return (
    <li className="grid gap-x-8 gap-y-4 py-6 first:pt-0 last:pb-0 md:grid-cols-[8.5rem_1fr_auto]">
      <p className={cn("text-3xl leading-none font-semibold tracking-tight tabular-nums", l.now ? "text-primary" : marked && "text-muted-foreground")}>
        {l.day && <span className="mb-1.5 block text-sm font-medium tracking-normal">{l.day}</span>}
        {l.time}
        {l.now && <span className="mt-2 block text-sm font-semibold tracking-normal">Now</span>}
      </p>
      <div className="min-w-0">
        <Link href={`/teach/students/${l.studentId}`} className="text-xl font-semibold tracking-tight hover:text-primary">{l.student}</Link>
        <p className="text-muted-foreground">{[l.instrument, l.location].filter(Boolean).join(", ")}</p>
        {!marked && (
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[0.95rem]">
            {l.next && <><dt className="text-muted-foreground">Next to learn</dt><dd className="font-medium">{l.next}</dd></>}
            <dt className="text-muted-foreground">Practice</dt><dd className="font-medium">{l.practised}</dd>
            {l.last && <><dt className="text-muted-foreground">Last time</dt><dd>{l.last}</dd></>}
          </dl>
        )}
      </div>
      <div className="flex gap-2 self-start">
        <button type="button" aria-pressed={status === "attended"} onClick={() => mark("attended")} className={cn(key, status === "attended" ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:border-primary")}>
          <Check className="h-4 w-4" /> Present
        </button>
        <button type="button" aria-pressed={status === "absent"} onClick={() => mark("absent")} className={cn(key, status === "absent" ? "border-foreground bg-foreground text-background" : "border-border bg-background hover:border-foreground")}>
          <X className="h-4 w-4" /> Absent
        </button>
      </div>
      {marked && (
        <ActionForm action={updateLesson.bind(null, l.id)} submitLabel={l.notes ? "Save note" : "Send note"} className="flex flex-wrap items-end gap-3 md:col-span-2 md:col-start-2" footerClassName="flex items-center gap-3">
          <input type="hidden" name="starts_at" value={l.local} />
          <label className="min-w-56 flex-1">
            <span className="mb-1.5 block text-sm text-muted-foreground">{status === "attended" ? `What should ${l.student.split(" ")[0]} practise? They see this in their studio.` : `A note for ${l.student.split(" ")[0]}, if you like`}</span>
            <input name="notes" maxLength={1000} defaultValue={l.notes} placeholder={status === "attended" ? "Hands together, slowly, bars 1 to 8" : ""} className={inputClass} />
          </label>
        </ActionForm>
      )}
    </li>
  );
}
