import { requireStudent } from "@/lib/portal/auth";
import { roadmapLabel } from "@/lib/portal/progress";
import { formatDateTime } from "@/lib/portal/format";
import { getInstructors } from "@/lib/instructors-server";
import EmailChoice from "@/components/portal/EmailChoice";
import { Card, Empty, StatusBadge } from "@/components/portal/ui";
import type { Lesson } from "@/lib/portal/types";

function LessonList({ lessons, instructorName }: { lessons: Lesson[]; instructorName: (slug: string) => string }) {
  return (
    <ul className="divide-y divide-border">
      {lessons.map((l) => (
        <li key={l.id} className="py-3 flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="font-medium text-foreground min-w-48">{formatDateTime(l.starts_at)}</span>
          <span className="text-sm text-muted-foreground flex-1">
            {[roadmapLabel(l.instrument), instructorName(l.instructor), l.location].filter(Boolean).join(", ")}
          </span>
          <StatusBadge status={l.status} />
          {l.notes && <p className="basis-full text-sm text-muted-foreground">{l.notes}</p>}
        </li>
      ))}
    </ul>
  );
}

export default async function LessonsPage() {
  const { supabase, profile } = await requireStudent();
  const { data } = await supabase
    .from("lessons")
    .select("*")
    .eq("student_id", profile.id)
    .order("starts_at", { ascending: false })
    .limit(100);
  const lessons = (data ?? []) as Lesson[];
  const instructors = await getInstructors();
  const instructorName = (slug: string) => instructors.find((i) => i.slug === slug)?.shortName ?? "";
  const now = new Date().toISOString();
  const upcoming = lessons.filter((l) => l.starts_at >= now && l.status === "scheduled").reverse();
  const past = lessons.filter((l) => !(l.starts_at >= now && l.status === "scheduled"));
  const attended = past.filter((l) => l.status === "attended").length;
  const counted = past.filter((l) => l.status === "attended" || l.status === "absent").length;

  return (
    <div className="space-y-6">
      <Card title="Upcoming">
        {upcoming.length ? <LessonList lessons={upcoming} instructorName={instructorName} /> : <Empty>No upcoming lessons scheduled yet.</Empty>}
      </Card>
      <Card
        title="History"
        action={counted > 0 && <span className="text-sm text-muted-foreground">Attendance {Math.round((attended / counted) * 100)}%</span>}
      >
        {past.length ? <LessonList lessons={past} instructorName={instructorName} /> : <Empty>Your past lessons will show here.</Empty>}
      </Card>
      <EmailChoice />
    </div>
  );
}
