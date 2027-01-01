import Link from "next/link";
import ActionForm from "@/components/portal/ActionForm";
import Welcome from "@/components/portal/Welcome";
import { Card, Empty, Field, inputClass } from "@/components/portal/ui";
import { requireAdmin } from "@/lib/portal/auth";
import { listAssignments, listTeachers, type Teacher } from "@/lib/portal/people";
import type { Profile } from "@/lib/portal/types";
import { changeAccess, handOver, invite, setPaused } from "./actions";

export default async function AccessPage({ searchParams }: { searchParams: Promise<{ added?: string; link?: string; to?: string; students?: string; lessons?: string }> }) {
  const { supabase, profile: me } = await requireAdmin();
  const { added, link, ...handed } = await searchParams;
  const [people, teachers, assignments] = await Promise.all([
    supabase.from("profiles").select("*").neq("role", "student").order("full_name"),
    listTeachers(supabase),
    listAssignments(supabase),
  ]);
  const staff = (people.data ?? []) as Profile[];
  const admins = staff.filter((p) => p.role === "admin"), logins = staff.filter((p) => p.role === "instructor");
  const without = teachers.filter((t) => !staff.some((p) => p.teaches_as === t.slug));
  const students = (slug: string | null) => new Set(assignments.filter((a) => a.instructor === slug).map((a) => a.student_id)).size;
  const welcome = staff.find((p) => p.id === added);
  const takenOver = teachers.find((t) => t.slug === handed.to);
  const activeAdmins = admins.filter((p) => p.active).length;

  return (
    <div className="space-y-6">
      {welcome && <Welcome person={welcome} />}
      {takenOver && (
        <p role="status" className="rounded-2xl bg-primary px-5 py-4 font-medium text-primary-foreground">
          {takenOver.name} now has {Number(handed.students) || 0} more {handed.students === "1" ? "student" : "students"}, and {Number(handed.lessons) || 0} upcoming {handed.lessons === "1" ? "lesson" : "lessons"} moved with them.
        </p>
      )}
      {activeAdmins < 2 && (
        <p className="rounded-2xl border border-brass/60 bg-brass/10 px-5 py-4">There is only one super admin. Add a second person you trust, so the school isn&apos;t locked out if one email stops working.</p>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <Card title="Super admins">
            <p className="-mt-2 mb-2 text-sm text-muted-foreground">See and change everything in the control room.</p>
            <ul className="divide-y divide-border">{admins.map((p) => <Person key={p.id} person={p} me={me} teachers={teachers} students={students(p.teaches_as)} />)}</ul>
          </Card>
          <Card title="Instructors">
            <p className="-mt-2 mb-2 text-sm text-muted-foreground">See only the students you give them. No fees, website forms or other instructors&apos; students.</p>
            {logins.length ? <ul className="divide-y divide-border">{logins.map((p) => <Person key={p.id} person={p} me={me} teachers={teachers} students={students(p.teaches_as)} />)}</ul> : <Empty>No instructor can sign in yet. Invite the first one.</Empty>}
          </Card>
          {without.length > 0 && (
            <Card title="Instructors without a login">
              <ul className="divide-y divide-border">
                {without.map((t) => (
                  <li key={t.slug} className="py-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span><strong className="font-semibold">{t.name}</strong><span className="block text-sm text-muted-foreground">{students(t.slug) || "No"} {students(t.slug) === 1 ? "student" : "students"}</span></span>
                      <Link href={`/admin/access?link=${t.slug}#invite`} className="rounded-full border border-border px-4 py-2 text-sm font-medium transition-colors hover:border-primary hover:text-primary">Invite</Link>
                    </div>
                    {students(t.slug) > 0 && <HandOver from={t} teachers={teachers} />}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
        <div id="invite" className="scroll-mt-24 lg:sticky lg:top-20 lg:col-span-2">
          <Card title="Invite someone">
            <ActionForm key={link ?? added ?? ""} action={invite} submitLabel="Give them access">
              <Field label="Name"><input name="full_name" required maxLength={120} defaultValue={teachers.find((t) => t.slug === link)?.name} className={inputClass} /></Field>
              <Field label="Email" hint="They sign in with this. No password needed."><input type="email" name="email" required className={inputClass} /></Field>
              <Field label="Phone (optional)" hint="To send them the address on WhatsApp"><input name="phone" maxLength={40} className={inputClass} /></Field>
              <RoleFields teachers={without} role="instructor" teachesAs={link ?? ""} />
            </ActionForm>
          </Card>
        </div>
      </div>
    </div>
  );
}

function RoleFields({ teachers, role, teachesAs }: { teachers: Teacher[]; role: string; teachesAs: string }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Access">
        <select name="role" defaultValue={role} className={inputClass}>
          <option value="instructor">Instructor</option>
          <option value="admin">Super admin</option>
        </select>
      </Field>
      <Field label="Which instructor are they?">
        <select name="teaches_as" defaultValue={teachesAs} className={inputClass}>
          <option value="">They don&apos;t teach</option>
          {teachers.map((t) => <option key={t.slug} value={t.slug}>{t.name}</option>)}
        </select>
      </Field>
    </div>
  );
}

function HandOver({ from, teachers }: { from: Teacher; teachers: Teacher[] }) {
  return (
    <details className="mt-2">
      <summary className="inline-block cursor-pointer list-none text-sm font-medium text-primary hover:underline [&::-webkit-details-marker]:hidden">Hand their students to someone else</summary>
      <ActionForm action={handOver.bind(null, from.slug)} submitLabel="Hand over all students" className="mt-3 flex flex-wrap items-end gap-3 rounded-xl bg-muted/50 p-4" footerClassName="flex flex-wrap items-center gap-3">
        <Field label={`Who takes over from ${from.shortName}?`} hint="Lessons still to come move too. Past lessons keep their instructor.">
          <select name="to" required defaultValue="" className={inputClass}>
            <option value="" disabled>Choose an instructor</option>
            {teachers.filter((t) => t.slug !== from.slug).map((t) => <option key={t.slug} value={t.slug}>{t.name}</option>)}
          </select>
        </Field>
      </ActionForm>
    </details>
  );
}

function Person({ person: p, me, teachers, students }: { person: Profile; me: Profile; teachers: Teacher[]; students: number }) {
  const teacher = teachers.find((t) => t.slug === p.teaches_as);
  return (
    <li className="py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className={`text-lg font-semibold ${p.active ? "" : "text-muted-foreground"}`}>{p.full_name || p.email}{p.id === me.id && <span className="font-normal text-muted-foreground"> (you)</span>}</p>
          <p className="text-sm text-muted-foreground">
            {[p.email, teacher ? `${students || "no"} ${students === 1 ? "student" : "students"}` : p.role === "instructor" && "not linked to an instructor", !p.active && "paused"].filter(Boolean).join(", ")}
          </p>
        </div>
        {p.id !== me.id && (
          <ActionForm key={String(p.active)} action={setPaused.bind(null, p.id, p.active)} submitLabel={p.active ? "Pause" : "Let them back in"} quiet className="text-right" footerClassName="flex flex-wrap items-center justify-end gap-3"><span className="sr-only">{p.full_name}</span></ActionForm>
        )}
      </div>
      <details className="mt-2">
        <summary className="inline-block cursor-pointer list-none text-sm font-medium text-primary hover:underline [&::-webkit-details-marker]:hidden">Change details</summary>
        <div className="mt-3 rounded-xl bg-muted/50 p-4">
          <ActionForm action={changeAccess.bind(null, p.id)} submitLabel="Save">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Name"><input name="full_name" required maxLength={120} defaultValue={p.full_name} className={inputClass} /></Field>
              <Field label="Phone"><input name="phone" maxLength={40} defaultValue={p.phone} className={inputClass} /></Field>
            </div>
            <RoleFields teachers={teachers} role={p.role} teachesAs={p.teaches_as ?? ""} />
          </ActionForm>
        </div>
      </details>
      {teacher && students > 0 && <HandOver from={teacher} teachers={teachers} />}
    </li>
  );
}
