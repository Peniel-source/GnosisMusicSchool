import Link from "next/link";
import PracticeBars from "@/components/teach/PracticeBars";
import { Card, Empty, ProgressBar } from "@/components/portal/ui";
import { requireInstructor } from "@/lib/portal/auth";
import { formatDateTime } from "@/lib/portal/format";
import { getPupils } from "@/lib/portal/teaching";

export default async function MyStudentsPage() {
  const { supabase, slug } = await requireInstructor();
  if (!slug) return null;
  const pupils = await getPupils(supabase, slug);
  if (!pupils.length) return <Card title="My students"><Empty>No one yet. The school assigns students to you, and they appear here straight away.</Empty></Card>;

  return (
    <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {pupils.map((p) => (
        <li key={p.id}>
          <Link href={`/teach/students/${p.id}`} className="studio-card flex h-full flex-col p-6 transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
            <span className="text-2xl font-semibold tracking-tight">{p.name}</span>
            <span className="mt-4 mb-6 block space-y-4">
              {p.instruments.map((i) => (
                <span key={i.slug} className="block">
                  <span className="mb-1.5 flex justify-between gap-3 text-sm"><span><strong className="font-semibold">{i.label}</strong>, {i.phase}</span><span className="text-muted-foreground tabular-nums">{i.done} of {i.total}</span></span>
                  <ProgressBar percent={i.percent} />
                </span>
              ))}
            </span>
            <span className="mt-auto block">
              <PracticeBars days={p.days} />
              <span className="mt-2 flex flex-wrap justify-between gap-x-4 text-sm text-muted-foreground">
                <span className={p.quiet ? "font-semibold text-foreground" : ""}>{p.quiet ? "Quiet for two weeks" : p.week ? `${p.week} min this week` : "No practice this week"}</span>
                <span>{p.nextLesson ? formatDateTime(p.nextLesson) : "No lesson booked"}</span>
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
