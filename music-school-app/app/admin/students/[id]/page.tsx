import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/portal/auth";
import { Card, Empty } from "@/components/portal/ui";
import ActionForm from "@/components/portal/ActionForm";
import StudentFields from "@/components/portal/StudentFields";
import LessonForm from "@/components/portal/LessonForm";
import LessonRow, { type LessonWithStudent } from "@/components/portal/LessonRow";
import Notes from "@/components/portal/Notes";
import Welcome from "@/components/portal/Welcome";
import RoadmapChecklist from "@/components/portal/RoadmapChecklist";
import { roadmapLabel, summarise } from "@/lib/portal/progress";
import { formatDate } from "@/lib/portal/format";
import { listAssignments, listTeachers } from "@/lib/portal/people";
import { toggleStudentMilestone } from "@/lib/portal/staff-actions";
import type { MilestoneProgress, PracticeLog, Profile, StudentNote } from "@/lib/portal/types";
import { updateStudent } from "../../actions";

export default async function StudentPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ added?: string }>;
}) {
  const { supabase, profile: me } = await requireAdmin();
  const { id } = await params;
  const { added } = await searchParams;

  const [profileRes, progressRes, lessonsRes, practiceRes, notesRes, assignments, teachers] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", id).maybeSingle(),
    supabase.from("milestone_progress").select("*").eq("student_id", id),
    supabase.from("lessons").select("*").eq("student_id", id).order("starts_at", { ascending: false }).limit(40),
    supabase.from("practice_logs").select("*").eq("student_id", id).order("practiced_on", { ascending: false }).limit(20),
    supabase.from("student_notes").select("*").eq("student_id", id).order("created_at", { ascending: false }),
    listAssignments(supabase, { student: id }),
    listTeachers(supabase),
  ]);
  const student = profileRes.data as Profile | null;
  if (!student) notFound();
  if (student.role !== "student") redirect("/admin/access");
  const progress = (progressRes.data ?? []) as MilestoneProgress[];
  const lessons = (lessonsRes.data ?? []) as LessonWithStudent[];
  const practice = (practiceRes.data ?? []) as PracticeLog[];
  const now = new Date().toISOString();
  const upcoming = lessons.filter((l) => l.starts_at >= now).reverse();
  const past = lessons.filter((l) => l.starts_at < now);

  return (
    <div className="space-y-6">
      <Link href="/admin/students" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="w-4 h-4" /> All students
      </Link>
      {added && (
        <Welcome person={student} />
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-2">
        <Card title={student.full_name || student.email}>
          <p className="text-sm text-muted-foreground mb-4">
            {student.email}, joined {formatDate(student.created_at)}
          </p>
          <ActionForm action={updateStudent.bind(null, student.id)} submitLabel="Save changes">
            <StudentFields teachers={teachers} defaults={{ ...student, taughtBy: Object.fromEntries(assignments.map((a) => [a.instrument, a.instructor])) }} />
            <p className="text-sm text-muted-foreground">Swap one instrument for another and upcoming lessons go with it. Remove one and its upcoming lessons are cancelled.</p>
            <label className="flex items-center gap-2 text-sm text-foreground">
              <input type="checkbox" name="active" defaultChecked={student.active} className="h-4 w-4 accent-[var(--primary)]" />
              Active (can sign in)
            </label>
          </ActionForm>
        </Card>
        <Notes studentId={student.id} notes={(notesRes.data ?? []) as StudentNote[]} me={me} />
        </div>

        <div className="lg:col-span-3 space-y-6">
          <Card title="Schedule lessons">
            <LessonForm fixedStudent={student} teachers={teachers} />
          </Card>
          <Card title="Upcoming lessons">
            {upcoming.length ? (
              <ul className="divide-y divide-border">
                {upcoming.map((l) => (
                  <LessonRow key={l.id} lesson={l} teachers={teachers} showStudent={false} />
                ))}
              </ul>
            ) : (
              <Empty>Nothing scheduled.</Empty>
            )}
          </Card>
          <Card title="Past lessons">
            {past.length ? (
              <ul className="divide-y divide-border">
                {past.map((l) => (
                  <LessonRow key={l.id} lesson={l} teachers={teachers} showStudent={false} />
                ))}
              </ul>
            ) : (
              <Empty>No past lessons yet.</Empty>
            )}
          </Card>
          <Card title="Practice log">
            {practice.length ? (
              <ul className="divide-y divide-border">
                {practice.map((p) => (
                  <li key={p.id} className="py-2.5 flex gap-4 text-sm">
                    <span className="min-w-32 text-foreground">{formatDate(p.practiced_on)}</span>
                    <span className="font-semibold text-primary min-w-16">{p.minutes} min</span>
                    <span className="text-muted-foreground">{[roadmapLabel(p.instrument), p.notes].filter(Boolean).join(", ")}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>No practice logged yet.</Empty>
            )}
          </Card>
        </div>
      </div>

      {student.instruments.map((slug) => {
        const done = progress.filter((p) => p.instrument === slug).map((p) => p.milestone_key);
        const summary = summarise(slug, new Set(done));
        if (!summary) return null;
        return (
          <Card key={slug}>
            <RoadmapChecklist
              slug={slug}
              roadmap={summary.roadmap}
              done={done}
              currentPhase={summary.currentPhase.number}
              onToggle={toggleStudentMilestone.bind(null, student.id)}
            />
          </Card>
        );
      })}
    </div>
  );
}
