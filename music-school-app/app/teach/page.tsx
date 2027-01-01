import Link from "next/link";
import RunningOrder, { type RunningLesson } from "@/components/teach/RunningOrder";
import StringsBand from "@/components/story/StringsBand";
import { requireInstructor } from "@/lib/portal/auth";
import { daysAgoInGhana, formatClock, formatDate, isoToGhanaLocal } from "@/lib/portal/format";
import { roadmapLabel } from "@/lib/portal/progress";
import { getPupils, withNames } from "@/lib/portal/teaching";
import type { Lesson } from "@/lib/portal/types";
import { shapeFor } from "@/lib/strings/shape";

const SESSION = 2 * 3600000;
const clock = (iso: string) => { const d = new Date(iso); return formatClock(d.getUTCHours() * 60 + d.getUTCMinutes()); };

/** "in 40 minutes", "in 3 hours" */
function until(ms: number) {
  const minutes = Math.round(ms / 60000);
  if (minutes < 60) return `in ${minutes} ${minutes === 1 ? "minute" : "minutes"}`;
  const hours = Math.round(minutes / 60);
  return `in ${hours} ${hours === 1 ? "hour" : "hours"}`;
}

export default async function TodayPage() {
  const { supabase, profile, slug } = await requireInstructor();
  if (!slug) return null;
  const now = new Date();
  const today = daysAgoInGhana(0);
  const [pupils, { data }] = await Promise.all([
    getPupils(supabase, slug),
    supabase
      .from("lessons")
      .select("*, student:profiles(full_name)")
      .eq("instructor", slug)
      .neq("status", "cancelled")
      .gte("starts_at", `${daysAgoInGhana(60)}T00:00:00Z`)
      .lt("starts_at", `${daysAgoInGhana(-14)}T00:00:00Z`)
      .order("starts_at"),
  ]);
  const lessons = await withNames((data ?? []) as (Lesson & { student: { full_name: string } | null })[]);

  const row = (l: (typeof lessons)[number]): RunningLesson => {
    const pupil = pupils.find((p) => p.id === l.student_id);
    const at = new Date(l.starts_at).getTime();
    const before = lessons.filter((x) => x.student_id === l.student_id && x.instrument === l.instrument && x.starts_at < l.starts_at && x.notes).at(-1);
    return {
      id: l.id,
      local: isoToGhanaLocal(l.starts_at),
      time: clock(l.starts_at),
      studentId: l.student_id,
      student: l.student?.full_name || pupil?.name || "Former student",
      instrument: l.instrument ? roadmapLabel(l.instrument) : "",
      location: l.location,
      status: l.status,
      notes: l.notes,
      next: pupil?.instruments.find((i) => i.slug === l.instrument)?.next ?? null,
      practised: pupil?.week ? `${pupil.week} minutes in the last 7 days` : "None logged in the last 7 days",
      last: before?.notes ?? null,
      now: l.status === "scheduled" && at <= now.getTime() && now.getTime() < at + SESSION,
    };
  };

  const todays = lessons.filter((l) => l.starts_at.startsWith(today));
  const unmarked = lessons.filter((l) => l.starts_at.slice(0, 10) < today && l.status === "scheduled").reverse();
  const live = todays.find((l) => row(l).now);
  const next = lessons.find((l) => l.starts_at > now.toISOString() && l.status === "scheduled");
  const nextToday = next?.starts_at.startsWith(today) ? next : undefined;
  const focus = live ?? next;
  const hour = now.getUTCHours();
  const first = (profile.full_name || "there").replace(/^(dr|mr|mrs|ms|miss|prof)\.?\s+/i, "").split(" ")[0];
  const who = focus && row(focus);
  const lead = !who
    ? pupils.length ? "You have no lessons booked. Your calendar is the place to add some." : "The school hasn't assigned you any students yet. They appear here as soon as it does."
    : live ? `${who.student} is here for ${who.instrument || "a lesson"}.`
    : nextToday ? `${who.student} is up next, ${until(new Date(nextToday.starts_at).getTime() - now.getTime())}.`
    : `Nothing ${todays.length ? "more " : ""}today. Next is ${who.student}, ${formatDate(focus!.starts_at)} at ${who.time}.`;

  const quiet = pupils.filter((p) => p.quiet);
  const unbooked = pupils.filter((p) => !p.nextLesson);

  return (
    <div className="space-y-5">
      <section className="stage relative isolate flex min-h-[22rem] flex-col justify-end overflow-hidden rounded-3xl p-6 sm:p-10">
        <StringsBand shape={focus?.instrument ? shapeFor(roadmapLabel(focus.instrument)) : "string"} className="-z-20" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,var(--background)_8%,transparent_75%)] md:bg-[linear-gradient(to_right,var(--background)_30%,transparent_75%)]" />
        <h1 className="max-w-[14ch] text-[clamp(2.4rem,5vw,4.6rem)] leading-[0.97] font-semibold tracking-[-0.035em] text-balance">
          Good {hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening"}, {first}
        </h1>
        <p className="mt-4 max-w-[44ch] text-lg leading-relaxed text-foreground/85">{lead}</p>
        <div className="mt-7 flex flex-wrap gap-2.5">
          {who && <Link href={`/teach/students/${who.studentId}`} className="rounded-full bg-brass px-6 py-3 font-semibold text-brass-foreground transition-colors hover:bg-brass-light">Open {who.student.split(" ")[0]}&apos;s page</Link>}
          <Link href="/teach/calendar" className="rounded-full border border-foreground/35 bg-background/50 px-5 py-3 font-medium transition-colors hover:border-foreground">Book a lesson</Link>
        </div>
      </section>

      <section className="studio-card p-6 sm:p-8">
        <h2 className="studio-title mb-6">Today{todays.length > 0 && <span className="text-muted-foreground">, {todays.length} {todays.length === 1 ? "lesson" : "lessons"}</span>}</h2>
        {todays.length ? <RunningOrder lessons={todays.map(row)} /> : <p className="text-muted-foreground">No lessons today.</p>}
      </section>

      {unmarked.length > 0 && (
        <section className="studio-card p-6 sm:p-8">
          <h2 className="studio-title">Were they there?</h2>
          <p className="mt-1 mb-6 text-muted-foreground">{unmarked.length === 1 ? "One earlier lesson has" : `${unmarked.length} earlier lessons have`} no attendance yet.</p>
          <RunningOrder lessons={unmarked.slice(0, 8).map((l) => ({ ...row(l), day: formatDate(l.starts_at).replace(/ \d{4}$/, "") }))} />
        </section>
      )}

      {(quiet.length > 0 || unbooked.length > 0) && (
        <section className="studio-card p-6 sm:p-8">
          <h2 className="studio-title mb-4">Worth a word</h2>
          <dl className="space-y-4">
            {[{ label: "No practice in two weeks", list: quiet }, { label: "No lesson booked", list: unbooked }].map(({ label, list }) => list.length > 0 && (
              <div key={label}>
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="mt-1 flex flex-wrap gap-x-4 gap-y-1">{list.map((p) => <Link key={p.id} href={`/teach/students/${p.id}`} className="font-medium hover:text-primary hover:underline">{p.name}</Link>)}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </div>
  );
}
