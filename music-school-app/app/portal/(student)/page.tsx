import Link from "next/link";
import { CalendarDays, Clock, Megaphone } from "lucide-react";
import { requireStudent } from "@/lib/portal/auth";
import { summarise, roadmapLabel } from "@/lib/portal/progress";
import { daysAgoInGhana, formatDate, formatDateTime, todayInGhana } from "@/lib/portal/format";
import { Card, Empty, ProgressBar, Stat } from "@/components/portal/ui";
import type { Announcement, Lesson, MilestoneProgress, PracticeLog } from "@/lib/portal/types";

export default async function StudentHome() {
  const { supabase, profile } = await requireStudent();
  const weekAgo = daysAgoInGhana(6);

  const [progressRes, lessonsRes, practiceRes, announcementsRes] = await Promise.all([
    supabase.from("milestone_progress").select("*").eq("student_id", profile.id),
    supabase
      .from("lessons")
      .select("*")
      .eq("student_id", profile.id)
      .eq("status", "scheduled")
      .gte("starts_at", new Date().toISOString())
      .order("starts_at")
      .limit(3),
    supabase.from("practice_logs").select("*").eq("student_id", profile.id).gte("practiced_on", weekAgo),
    supabase.from("announcements").select("*").order("created_at", { ascending: false }).limit(5),
  ]);

  const progress = (progressRes.data ?? []) as MilestoneProgress[];
  const lessons = (lessonsRes.data ?? []) as Lesson[];
  const practice = (practiceRes.data ?? []) as PracticeLog[];
  const announcements = (announcementsRes.data ?? []) as Announcement[];

  const summaries = profile.instruments
    .map((slug) => summarise(slug, new Set(progress.filter((p) => p.instrument === slug).map((p) => p.milestone_key))))
    .filter((s) => s !== null);

  const weekMinutes = practice.reduce((n, p) => n + p.minutes, 0);
  const daysPractised = new Set(practice.map((p) => p.practiced_on)).size;
  const practisedToday = practice.some((p) => p.practiced_on === todayInGhana());

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2 space-y-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <Stat label="Practice this week" value={`${weekMinutes} min`} />
          <Stat label="Days practised" value={`${daysPractised} / 7`} />
          <Stat label="Lessons coming up" value={lessons.length} />
        </div>

        <Card title="My roadmap" action={<Link href="/portal/progress" className="text-sm font-semibold text-primary">Open</Link>}>
          {summaries.length === 0 ? (
            <Empty>Your instrument hasn&apos;t been set yet. The school will add it for you.</Empty>
          ) : (
            <div className="space-y-5">
              {summaries.map((s) => (
                <div key={s.slug}>
                  <div className="flex items-baseline justify-between gap-3 mb-2">
                    <p className="font-semibold text-foreground">{roadmapLabel(s.slug)}</p>
                    <p className="text-sm text-muted-foreground">
                      {s.done} of {s.total} milestones · Phase {s.currentPhase.number}: {s.currentPhase.name}
                    </p>
                  </div>
                  <ProgressBar percent={s.percent} />
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card title="Next lessons" action={<Link href="/portal/lessons" className="text-sm font-semibold text-primary">All lessons</Link>}>
          {lessons.length === 0 ? (
            <Empty>No upcoming lessons scheduled yet.</Empty>
          ) : (
            <ul className="divide-y divide-border">
              {lessons.map((l) => (
                <li key={l.id} className="flex items-center gap-3 py-3">
                  <CalendarDays className="w-4 h-4 text-primary shrink-0" />
                  <span className="font-medium text-foreground">{formatDateTime(l.starts_at)}</span>
                  <span className="text-sm text-muted-foreground">
                    {[roadmapLabel(l.instrument), l.location].filter(Boolean).join(" · ")}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="space-y-6">
        <Card>
          <div className="flex items-start gap-3">
            <Clock className="w-5 h-5 text-primary mt-0.5" />
            <div>
              <p className="font-semibold text-foreground">{practisedToday ? "Nice, you practised today." : "Haven't practised today?"}</p>
              <p className="text-sm text-muted-foreground mt-1">Logging even 10 minutes keeps your streak going.</p>
              <Link href="/portal/practice" className="mt-3 inline-block text-sm font-semibold text-primary">Log practice</Link>
            </div>
          </div>
        </Card>

        <Card title={<span className="inline-flex items-center gap-2"><Megaphone className="w-4 h-4 text-primary" />Announcements</span>}>
          {announcements.length === 0 ? (
            <Empty>No announcements right now.</Empty>
          ) : (
            <ul className="space-y-4">
              {announcements.map((a) => (
                <li key={a.id}>
                  <p className="font-semibold text-foreground">{a.title}</p>
                  <p className="text-xs text-muted-foreground">{formatDate(a.created_at)}</p>
                  {a.body && <p className="text-sm text-muted-foreground mt-1 whitespace-pre-line">{a.body}</p>}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
