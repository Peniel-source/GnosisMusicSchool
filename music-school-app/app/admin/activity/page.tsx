import Link from "next/link";
import { Card, Empty, inputClass } from "@/components/portal/ui";
import { toLines, type Activity } from "@/lib/portal/activity";
import { requireAdmin } from "@/lib/portal/auth";
import { formatClock, formatDate } from "@/lib/portal/format";
import type { Profile } from "@/lib/portal/types";

const PAGE = 100;

export default async function ActivityPage({ searchParams }: { searchParams: Promise<{ who?: string; before?: string }> }) {
  const { supabase } = await requireAdmin();
  const params = await searchParams;
  const who = /^[0-9a-f-]{36}$/i.test(params.who ?? "") ? params.who : undefined;
  const before = Number(params.before) || undefined;
  let query = supabase.from("activity").select("*").order("id", { ascending: false }).limit(PAGE);
  if (who) query = query.eq("actor_id", who);
  if (before) query = query.lt("id", before);
  const [{ data, error }, staff] = await Promise.all([query, supabase.from("profiles").select("id, full_name, email").neq("role", "student").order("full_name")]);
  const rows = (data ?? []) as Activity[];
  const days = new Map<string, Activity[]>();
  for (const a of rows) days.set(a.at.slice(0, 10), [...(days.get(a.at.slice(0, 10)) ?? []), a]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <p className="max-w-xl text-muted-foreground">What super admins and instructors changed, newest first. Nobody can edit or clear this list. The text of private notes is not kept here.</p>
        <form className="flex items-center gap-2">
          <select name="who" aria-label="Show changes by" defaultValue={who ?? ""} className={inputClass}>
            <option value="">Everyone</option>
            {((staff.data ?? []) as Profile[]).map((p) => <option key={p.id} value={p.id}>{p.full_name || p.email}</option>)}
          </select>
          <button className="rounded-full border border-border px-5 py-2.5 text-sm font-semibold transition-colors hover:border-primary hover:text-primary">Show</button>
        </form>
      </div>
      <Card>
        {error ? <Empty>The activity list isn&apos;t set up yet. Run supabase/staff.sql once in Supabase.</Empty> : rows.length === 0 ? <Empty>Nothing {before ? "older" : "yet"}.</Empty> : [...days].map(([day, list]) => (
          <section key={day} className="grid gap-x-8 border-b border-border py-5 first:pt-0 last:border-0 last:pb-0 md:grid-cols-[11rem_1fr]">
            <h2 className="mb-2 font-semibold">{formatDate(`${day}T12:00:00Z`)}</h2>
            <ol className="space-y-2.5">
              {toLines(list).map(({ first: a, text }) => {
                const at = new Date(a.at);
                const sentence = <><strong className="font-semibold">{a.actor_name}</strong> {text}</>;
                return (
                  <li key={a.id} className="grid grid-cols-[4.6rem_1fr] gap-3">
                    <time dateTime={a.at} className="text-sm leading-6 text-muted-foreground tabular-nums">{formatClock(at.getUTCHours() * 60 + at.getUTCMinutes())}</time>
                    {a.student_id ? <Link href={`/admin/students/${a.student_id}`} className="hover:text-primary">{sentence}</Link> : <span>{sentence}</span>}
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </Card>
      {rows.length === PAGE && <Link href={`/admin/activity?${who ? `who=${who}&` : ""}before=${rows.at(-1)!.id}`} className="inline-block rounded-full border border-border px-5 py-2.5 font-medium transition-colors hover:border-primary">Older changes</Link>}
    </div>
  );
}
