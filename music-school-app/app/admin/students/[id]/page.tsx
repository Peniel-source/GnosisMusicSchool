import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/portal/auth";
import { Card, Empty, Field, inputClass } from "@/components/portal/ui";
import ActionForm from "@/components/portal/ActionForm";
import StudentFields from "@/components/portal/StudentFields";
import RoadmapChecklist from "@/components/portal/RoadmapChecklist";
import { roadmapLabel, summarise } from "@/lib/portal/progress";
import { formatDate } from "@/lib/portal/format";
import type { MilestoneProgress, PracticeLog, Profile } from "@/lib/portal/types";
import { toggleStudentMilestone, updateStudent } from "../../actions";
import LessonRow, { type LessonWithStudent } from "../../LessonRow";
import LessonForm from "../../LessonForm";

export default async function StudentPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ added?: string }>;
}) {
  const { supabase } = await requireAdmin();
  const { id } = await params;
  const { added } = await searchParams;

  const [profileRes, progressRes, lessonsRes, practiceRes] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", id).maybeSingle(),
    supabase.from("milestone_progress").select("*").eq("student_id", id),
    supabase.from("lessons").select("*").eq("student_id", id).order("starts_at", { ascending: false }).limit(40),
    supabase.from("practice_logs").select("*").eq("student_id", id).order("practiced_on", { ascending: false }).limit(20),
  ]);
  const student = profileRes.data as Profile | null;
  if (!student) notFound();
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
        <Welcome student={student} />
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        <Card title={student.full_name || student.email} className="lg:col-span-2 h-fit">
          <p className="text-sm text-muted-foreground mb-4">
            {student.email} · joined {formatDate(student.created_at)}
          </p>
          <ActionForm action={updateStudent.bind(null, student.id)} submitLabel="Save changes">
            <StudentFields defaults={student} />
            <Field label="Private notes (students can't see these)">
              <textarea name="notes" rows={3} defaultValue={student.notes} className={inputClass} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Access">
                <select name="role" defaultValue={student.role} className={inputClass}>
                  <option value="student">Student</option>
                  <option value="admin">Admin</option>
                </select>
              </Field>
              <label className="flex items-center gap-2 pt-6 text-sm text-foreground">
                <input type="checkbox" name="active" defaultChecked={student.active} className="accent-[var(--primary)]" />
                Active (can sign in)
              </label>
            </div>
          </ActionForm>
        </Card>

        <div className="lg:col-span-3 space-y-6">
          <Card title="Schedule lessons">
            <LessonForm fixedStudent={student} />
          </Card>
          <Card title="Upcoming lessons">
            {upcoming.length ? (
              <ul className="divide-y divide-border">
                {upcoming.map((l) => (
                  <LessonRow key={l.id} lesson={l} showStudent={false} />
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
                  <LessonRow key={l.id} lesson={l} showStudent={false} />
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
                    <span className="text-muted-foreground">{[roadmapLabel(p.instrument), p.notes].filter(Boolean).join(" · ")}</span>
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

/** After adding a student: their sign-in address, ready to send. */
async function Welcome({ student }: { student: Profile }) {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  const address = `${host.startsWith("localhost") ? "http" : "https"}://${host}/portal/login`;
  const first = student.full_name.split(" ")[0];
  const message = `Hi ${first}, welcome to Gnosis Music Academy! Your studio is ready. Sign in at ${address} with ${student.email}. There's no password: we email you a sign-in link.`;
  // Ghana numbers are written 024…, WhatsApp needs 23324…
  const digits = student.phone.replace(/\D/g, "").replace(/^0(?=\d{9}$)/, "233");
  return (
    <div className="stage flex flex-wrap items-center justify-between gap-5 rounded-3xl p-6 sm:p-7">
      <div className="max-w-xl">
        <p className="text-2xl font-semibold tracking-tight">{student.full_name} is in</p>
        <p className="mt-1.5 text-foreground/80">Send them their sign-in address: <strong className="font-semibold text-foreground">{address}</strong>. They sign in with {student.email}.</p>
      </div>
      <a href={`https://wa.me/${digits}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" className="rounded-full bg-brass px-6 py-3 font-semibold text-brass-foreground transition-colors hover:bg-brass-light">
        Send on WhatsApp
      </a>
    </div>
  );
}
