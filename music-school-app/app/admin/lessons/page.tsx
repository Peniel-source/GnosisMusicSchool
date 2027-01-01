import Link from "next/link";
import { requireAdmin } from "@/lib/portal/auth";
import { Card, Empty } from "@/components/portal/ui";
import { formatDate, formatSlot, WEEKDAYS } from "@/lib/portal/format";
import LessonForm from "@/components/portal/LessonForm";
import LessonRow, { type LessonWithStudent } from "@/components/portal/LessonRow";
import { listSlots, listTeachers } from "@/lib/portal/people";

const RANGES = {
  week: { label: "Next 7 days", from: 0, to: 7 },
  past: { label: "Last 14 days", from: -14, to: 0 },
  month: { label: "Next 30 days", from: 0, to: 30 },
} as const;

export default async function LessonsPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const { supabase } = await requireAdmin();
  const { range: rangeParam } = await searchParams;
  const rangeKey = (rangeParam && rangeParam in RANGES ? rangeParam : "week") as keyof typeof RANGES;
  const range = RANGES[rangeKey];

  const today = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00Z");
  const from = new Date(today.getTime() + range.from * 86400000);
  const to = new Date(today.getTime() + range.to * 86400000);

  const [lessonsRes, studentsRes, teachers, slots] = await Promise.all([
    supabase
      .from("lessons")
      .select("*, student:profiles(full_name)")
      .gte("starts_at", from.toISOString())
      .lt("starts_at", to.toISOString())
      .order("starts_at", { ascending: rangeKey !== "past" }),
    supabase.from("profiles").select("id, full_name").eq("role", "student").eq("active", true).order("full_name"),
    listTeachers(supabase),
    listSlots(supabase),
  ]);
  const lessons = (lessonsRes.data ?? []) as LessonWithStudent[];

  // Group by day
  const days = new Map<string, LessonWithStudent[]>();
  for (const l of lessons) {
    const day = l.starts_at.slice(0, 10);
    days.set(day, [...(days.get(day) ?? []), l]);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2 space-y-6">
        <div className="flex flex-wrap gap-2">
          {Object.entries(RANGES).map(([key, r]) => (
            <Link
              key={key}
              href={`/admin/lessons?range=${key}`}
              className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${
                key === rangeKey ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {r.label}
            </Link>
          ))}
        </div>
        {days.size === 0 ? (
          <Card>
            <Empty>No lessons in this period.</Empty>
          </Card>
        ) : (
          [...days.entries()].map(([day, list]) => (
            <Card key={day} title={formatDate(`${day}T12:00:00Z`)}>
              <ul className="divide-y divide-border">
                {list.map((l) => (
                  <LessonRow key={l.id} lesson={l} teachers={teachers} />
                ))}
              </ul>
            </Card>
          ))
        )}
      </div>
      <div className="space-y-6">
        <Card title="Schedule a lesson">
          <LessonForm students={studentsRes.data ?? []} teachers={teachers} />
        </Card>
        <Card title="When instructors are free">
          {slots.length ? (
            <dl className="space-y-3 text-sm">
              {teachers.filter((t) => slots.some((s) => s.instructor === t.slug)).map((t) => (
                <div key={t.slug}>
                  <dt className="font-semibold">{t.name}</dt>
                  {slots.filter((s) => s.instructor === t.slug).map((s) => <dd key={s.id} className="text-muted-foreground">{WEEKDAYS[s.weekday]}, {formatSlot(s)}</dd>)}
                </div>
              ))}
            </dl>
          ) : <Empty>Instructors set their free hours in their own calendar. They show here once they do.</Empty>}
        </Card>
      </div>
    </div>
  );
}
