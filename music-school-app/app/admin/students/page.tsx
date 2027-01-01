import Link from "next/link";
import { requireAdmin } from "@/lib/portal/auth";
import { Card, Empty, Field, inputClass } from "@/components/portal/ui";
import ActionForm from "@/components/portal/ActionForm";
import StudentFields from "@/components/portal/StudentFields";
import { roadmapLabel, roadmapOptions } from "@/lib/portal/progress";
import { listAssignments, listTeachers } from "@/lib/portal/people";
import type { Profile } from "@/lib/portal/types";
import { createStudent } from "../actions";

/** Match a free-text instrument from a website form ("Piano", "Guitar") to one roadmap. */
function guessRoadmaps(instrument?: string) {
  const wanted = instrument?.trim().toLowerCase();
  if (!wanted) return [];
  const exact = roadmapOptions.find((r) => r.label.toLowerCase() === wanted);
  const partial = roadmapOptions.find((r) => r.label.toLowerCase().includes(wanted) || wanted.includes(r.label.toLowerCase()));
  const match = exact ?? partial;
  return match ? [match.slug] : [];
}

export default async function StudentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; show?: string; name?: string; email?: string; phone?: string; instrument?: string; form?: string }>;
}) {
  const { supabase } = await requireAdmin();
  const sp = await searchParams;
  const showAll = sp.show === "all";

  let query = supabase.from("profiles").select("*").eq("role", "student").order("full_name");
  if (!showAll) query = query.eq("active", true);
  if (sp.q) query = query.or(`full_name.ilike.%${sp.q.replace(/[%,()]/g, "")}%,email.ilike.%${sp.q.replace(/[%,()]/g, "")}%`);
  const { data } = await query;
  const people = (data ?? []) as Profile[];
  const [assignments, teachers] = await Promise.all([listAssignments(supabase), listTeachers(supabase)]);
  const learning = (p: Profile) =>
    p.instruments
      .map((slug) => {
        const who = assignments.find((a) => a.student_id === p.id && a.instrument === slug)?.instructor;
        return `${roadmapLabel(slug)} with ${teachers.find((t) => t.slug === who)?.shortName ?? "no instructor yet"}`;
      })
      .join(", ");

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <Card
        title={`${showAll ? "All students" : "Active students"} (${people.length})`}
        className="lg:col-span-3"
        action={
          <Link href={showAll ? "/admin/students" : "/admin/students?show=all"} className="text-sm font-semibold text-primary">
            {showAll ? "Active only" : "Include inactive"}
          </Link>
        }
      >
        <form className="mb-4">
          {showAll && <input type="hidden" name="show" value="all" />}
          <input name="q" defaultValue={sp.q} placeholder="Search by name or email" className={inputClass} />
        </form>
        {people.length === 0 ? (
          <Empty>No students yet. Add your first one with the form.</Empty>
        ) : (
          <ul className="divide-y divide-border">
            {people.map((p) => (
              <li key={p.id}>
                <Link href={`/admin/students/${p.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 hover:bg-muted/40 -mx-2 px-2 rounded-lg">
                  <span className="font-semibold text-foreground min-w-40">{p.full_name || "Unnamed"}</span>
                  <span className="flex-1 text-sm text-muted-foreground">
                    {learning(p)}
                  </span>
                  {!p.active && <span className="text-sm font-semibold text-muted-foreground">Inactive</span>}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Add a student" className="lg:col-span-2 h-fit">
        <div id="add" />
        <p className="text-sm text-muted-foreground mb-4">
          This creates their login. Next you can send them their sign-in address.
        </p>
        <ActionForm action={createStudent} submitLabel="Add student">
          {sp.form && <input type="hidden" name="form" value={sp.form} />}
          <Field label="Email">
            <input type="email" name="email" required defaultValue={sp.email} className={inputClass} />
          </Field>
          <StudentFields teachers={teachers} defaults={{ full_name: sp.name, phone: sp.phone, instruments: guessRoadmaps(sp.instrument) }} />
        </ActionForm>
      </Card>
    </div>
  );
}
