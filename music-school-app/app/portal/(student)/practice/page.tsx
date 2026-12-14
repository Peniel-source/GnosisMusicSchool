import { requireStudent } from "@/lib/portal/auth";
import { roadmapLabel } from "@/lib/portal/progress";
import { formatDate, todayInGhana } from "@/lib/portal/format";
import { Card, Empty } from "@/components/portal/ui";
import PracticeForm from "@/components/portal/PracticeForm";
import DeleteButton from "@/components/portal/DeleteButton";
import type { PracticeLog } from "@/lib/portal/types";
import { addPracticeLog, deletePracticeLog } from "../actions";

export default async function PracticePage() {
  const { supabase, profile } = await requireStudent();
  const { data } = await supabase
    .from("practice_logs")
    .select("*")
    .eq("student_id", profile.id)
    .order("practiced_on", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(60);
  const logs = (data ?? []) as PracticeLog[];
  const total = logs.reduce((n, l) => n + l.minutes, 0);

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card title="Log practice" className="lg:col-span-1 h-fit">
        <PracticeForm
          action={addPracticeLog}
          today={todayInGhana()}
          instruments={profile.instruments.map((slug) => ({ slug, label: roadmapLabel(slug) }))}
        />
      </Card>
      <Card
        title="Recent practice"
        className="lg:col-span-2"
        action={logs.length > 0 && <span className="text-sm text-muted-foreground">{Math.round(total / 60)} h total</span>}
      >
        {logs.length === 0 ? (
          <Empty>Nothing logged yet. Your first session goes here.</Empty>
        ) : (
          <ul className="divide-y divide-border">
            {logs.map((l) => (
              <li key={l.id} className="py-3 flex items-start gap-4">
                <div className="min-w-32">
                  <p className="font-medium text-foreground">{formatDate(l.practiced_on)}</p>
                  <p className="text-sm text-primary font-semibold">{l.minutes} min</p>
                </div>
                <div className="flex-1 text-sm text-muted-foreground">
                  {l.instrument && <p className="font-medium text-foreground">{roadmapLabel(l.instrument)}</p>}
                  {l.notes && <p className="whitespace-pre-line">{l.notes}</p>}
                </div>
                <DeleteButton action={deletePracticeLog.bind(null, l.id)} label="Delete entry" />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
