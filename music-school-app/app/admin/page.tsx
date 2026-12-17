import Link from "next/link";
import { requireAdmin } from "@/lib/portal/auth";
import { Card, Empty, Stat } from "@/components/portal/ui";
import { FORM_LABELS, countNewSubmissions, getSubmissions, submissionSummary } from "@/lib/portal/forms";
import { formatDate } from "@/lib/portal/format";
import LessonRow, { type LessonWithStudent } from "./LessonRow";

export default async function AdminHome() {
  const { supabase } = await requireAdmin();
  const now = new Date();
  const todayStart = new Date(now.toISOString().slice(0, 10) + "T00:00:00Z");
  const todayEnd = new Date(todayStart.getTime() + 86400000);
  const weekAgo = new Date(todayStart.getTime() - 6 * 86400000);

  const [studentsRes, todayRes, weekRes, practiceRes, forms, newForms] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "student").eq("active", true),
    supabase
      .from("lessons")
      .select("*, student:profiles(full_name)")
      .gte("starts_at", todayStart.toISOString())
      .lt("starts_at", todayEnd.toISOString())
      .order("starts_at"),
    supabase.from("lessons").select("status").gte("starts_at", weekAgo.toISOString()).lt("starts_at", now.toISOString()),
    supabase.from("practice_logs").select("minutes").gte("practiced_on", weekAgo.toISOString().slice(0, 10)),
    getSubmissions(supabase, { limit: 8 }),
    countNewSubmissions(supabase),
  ]);

  const today = (todayRes.data ?? []) as LessonWithStudent[];
  const week = (weekRes.data ?? []) as { status: string }[];
  const attended = week.filter((l) => l.status === "attended").length;
  const counted = week.filter((l) => l.status === "attended" || l.status === "absent").length;
  const practiceMinutes = (practiceRes.data ?? []).reduce((n: number, p: { minutes: number }) => n + p.minutes, 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat label="Active students" value={studentsRes.count ?? 0} />
        <Stat label="Lessons today" value={today.length} />
        <Stat label="Attendance (7 days)" value={counted ? `${Math.round((attended / counted) * 100)}%` : "–"} />
        <Stat label="Student practice (7 days)" value={`${Math.round(practiceMinutes / 60)} h`} />
      </div>

      <Card title="Today's lessons" action={<Link href="/admin/lessons" className="text-sm font-semibold text-primary">All lessons</Link>}>
        {today.length ? (
          <ul className="divide-y divide-border">
            {today.map((l) => (
              <LessonRow key={l.id} lesson={l} />
            ))}
          </ul>
        ) : (
          <Empty>No lessons scheduled for today.</Empty>
        )}
      </Card>

      <Card
        title={
          <span className="flex items-center gap-2">
            Latest website forms
            {newForms > 0 && <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground">{newForms} new</span>}
          </span>
        }
        action={<Link href="/admin/forms" className="text-sm font-semibold text-primary">All forms</Link>}
      >
        {forms.error === "not-set-up" ? (
          <Empty>Run supabase/forms.sql once (see the Website forms tab) to see registrations and bookings here.</Empty>
        ) : forms.error ? (
          <Empty>Couldn&apos;t load forms: {forms.error}</Empty>
        ) : forms.submissions.length === 0 ? (
          <Empty>No submissions yet.</Empty>
        ) : (
          <ul className="divide-y divide-border">
            {forms.submissions.map((s) => (
              <li key={s.id} className="py-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                <span className="font-semibold text-foreground min-w-28 flex items-center gap-2">
                  {s.status === "new" && <span className="w-2 h-2 rounded-full bg-primary" aria-label="New" />}
                  {FORM_LABELS[s.form_name] ?? s.form_name}
                </span>
                <span className="flex-1 text-muted-foreground">{submissionSummary(s)}</span>
                <span className="text-muted-foreground">{formatDate(s.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
