import Link from "next/link";
import { requireAdmin } from "@/lib/portal/auth";
import { Card, Empty } from "@/components/portal/ui";
import { formatDate } from "@/lib/portal/format";
import LessonRow, { type LessonWithStudent } from "../LessonRow";
import LessonForm from "../LessonForm";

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

  const [lessonsRes, studentsRes] = await Promise.all([
    supabase
      .from("lessons")
      .select("*, student:profiles(full_name)")
      .gte("starts_at", from.toISOString())
      .lt("starts_at", to.toISOString())
      .order("starts_at", { ascending: rangeKey !== "past" }),
    supabase.from("profiles").select("id, full_name").eq("role", "student").eq("active", true).order("full_name"),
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
                  <LessonRow key={l.id} lesson={l} />
                ))}
              </ul>
            </Card>
          ))
        )}
      </div>
      <Card title="Schedule a lesson" className="h-fit">
        <LessonForm students={studentsRes.data ?? []} />
      </Card>
    </div>
  );
}
