import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MessageCircle, Phone } from "lucide-react";
import LessonForm from "@/components/portal/LessonForm";
import LessonRow, { type LessonWithStudent } from "@/components/portal/LessonRow";
import Notes from "@/components/portal/Notes";
import RoadmapChecklist from "@/components/portal/RoadmapChecklist";
import { Card, Empty, ghostButtonClass } from "@/components/portal/ui";
import PracticeBars from "@/components/teach/PracticeBars";
import { requireInstructor } from "@/lib/portal/auth";
import { formatDate } from "@/lib/portal/format";
import { listTeachers } from "@/lib/portal/people";
import { roadmapLabel, summarise } from "@/lib/portal/progress";
import { toggleStudentMilestone } from "@/lib/portal/staff-actions";
import { getPupils, lessonChoices } from "@/lib/portal/teaching";
import type { MilestoneProgress, PracticeLog, Profile, StudentNote } from "@/lib/portal/types";
import { getSettings } from "@/lib/settings-server";
import { phoneLink } from "@/lib/settings";

export default async function MyStudentPage({ params }: { params: Promise<{ id: string }> }) {
  const { supabase, profile: me, slug } = await requireInstructor();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  // Super admins who teach can read everyone, so being on the list is what counts.
  const pupil = (await getPupils(supabase, slug)).find((p) => p.id === id);
  if (!pupil) notFound();

  const [person, progress, lessonRows, practice, notes, teachers, settings] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", id).maybeSingle(),
    supabase.from("milestone_progress").select("*").eq("student_id", id),
    supabase.from("lessons").select("*").eq("student_id", id).order("starts_at", { ascending: false }).limit(40),
    supabase.from("practice_logs").select("*").eq("student_id", id).order("practiced_on", { ascending: false }).limit(12),
    supabase.from("student_notes").select("*").eq("student_id", id).eq("office_only", false).order("created_at", { ascending: false }),
    listTeachers(supabase),
    getSettings(),
  ]);
  const student = person.data as Profile | null;
  if (!student) notFound();
  const lessons = (lessonRows.data ?? []) as LessonWithStudent[];
  const now = new Date().toISOString();
  const upcoming = lessons.filter((l) => l.starts_at >= now).reverse();
  const past = lessons.filter((l) => l.starts_at < now);
  const marked = past.filter((l) => l.status === "attended" || l.status === "absent");
  const others = student.instruments.filter((s) => !pupil.instruments.some((i) => i.slug === s));
  const list = (rows: LessonWithStudent[]) => (
    <ul className="divide-y divide-border">{rows.map((l) => <LessonRow key={l.id} base="/teach" lesson={l} teachers={l.instructor === slug ? [] : teachers} locked={l.instructor !== slug} showStudent={false} />)}</ul>
  );

  return (
    <div className="space-y-6">
      <Link href="/teach/students" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> My students</Link>

      <header className="grid items-end gap-6 md:grid-cols-[1fr_20rem]">
        <div>
          <h1 className="text-[clamp(2.2rem,5vw,4rem)] leading-none font-semibold tracking-[-0.035em]">{pupil.name}</h1>
          <p className="mt-3 text-lg text-muted-foreground">
            {pupil.instruments.map((i) => i.label).join(" and ")} with you{others.length > 0 && `, ${others.map(roadmapLabel).join(" and ")} with someone else`}
          </p>
          {student.phone && (
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={`tel:${phoneLink(student.phone)}`} className={`${ghostButtonClass} text-sm`}><Phone className="h-4 w-4" /> {student.phone}</a>
              <a href={`https://wa.me/${phoneLink(student.phone).slice(1)}`} target="_blank" rel="noopener noreferrer" className={`${ghostButtonClass} text-sm`}><MessageCircle className="h-4 w-4" /> WhatsApp</a>
            </div>
          )}
        </div>
        <div>
          <PracticeBars days={pupil.days} className="h-16" />
          <p className="mt-2 text-sm text-muted-foreground">{pupil.days.reduce((a, b) => a + b, 0)} minutes in four weeks, {pupil.week} this week{marked.length > 0 && `. Came to ${marked.filter((l) => l.status === "attended").length} of ${marked.length} lessons`}</p>
        </div>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <Card title="Coming up">{upcoming.length ? list(upcoming) : <Empty>Nothing booked yet.</Empty>}</Card>
          <Card title="Past lessons">{past.length ? list(past) : <Empty>No past lessons yet.</Empty>}</Card>
        </div>
        <div className="space-y-6 lg:col-span-2">
          <Notes studentId={id} notes={(notes.data ?? []) as StudentNote[]} me={me} />
          <Card title="Book a lesson">
            {settings.switches.instructorsCanBook || me.role === "admin" ? <LessonForm mine={lessonChoices([pupil])} /> : <Empty>The school is booking lessons itself at the moment.</Empty>}
          </Card>
          <Card title="Practice log">
            {practice.data?.length ? (
              <ul className="divide-y divide-border">
                {(practice.data as PracticeLog[]).map((p) => (
                  <li key={p.id} className="py-2.5 text-sm">
                    <span className="flex justify-between gap-3"><span>{formatDate(p.practiced_on)}</span><strong className="font-semibold text-primary">{p.minutes} min</strong></span>
                    {(p.instrument || p.notes) && <span className="text-muted-foreground">{[p.instrument && roadmapLabel(p.instrument), p.notes].filter(Boolean).join(", ")}</span>}
                  </li>
                ))}
              </ul>
            ) : <Empty>No practice logged yet.</Empty>}
          </Card>
        </div>
      </div>

      {pupil.instruments.map(({ slug: instrument }) => {
        const done = ((progress.data ?? []) as MilestoneProgress[]).filter((p) => p.instrument === instrument).map((p) => p.milestone_key);
        const summary = summarise(instrument, new Set(done));
        return summary && (
          <Card key={instrument}>
            <RoadmapChecklist slug={instrument} roadmap={summary.roadmap} done={done} currentPhase={summary.currentPhase.number} onToggle={toggleStudentMilestone.bind(null, id)} />
          </Card>
        );
      })}
    </div>
  );
}
