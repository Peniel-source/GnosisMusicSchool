import ActionForm from "@/components/portal/ActionForm";
import DeleteButton from "@/components/portal/DeleteButton";
import { Card, Empty, Field, inputClass } from "@/components/portal/ui";
import { requireInstructor } from "@/lib/portal/auth";
import { formatDate } from "@/lib/portal/format";
import { deleteAnnouncement, postAnnouncement } from "@/lib/portal/staff-actions";
import { getPupils } from "@/lib/portal/teaching";
import type { Announcement } from "@/lib/portal/types";

export default async function MessagesPage() {
  const { supabase, slug } = await requireInstructor();
  if (!slug) return null;
  const [pupils, { data }] = await Promise.all([getPupils(supabase, slug), supabase.from("announcements").select("*").order("created_at", { ascending: false }).limit(60)]);
  const all = (data ?? []) as Announcement[];
  const own = all.filter((a) => a.instructor === slug), school = all.filter((a) => !a.instructor).slice(0, 10);
  const item = (a: Announcement, remove: boolean) => (
    <li key={a.id} className="flex items-start gap-4 py-3.5">
      <div className="flex-1">
        <p className="font-semibold">{a.title}</p>
        <p className="text-sm text-muted-foreground">{formatDate(a.created_at)}</p>
        {a.body && <p className="mt-1 whitespace-pre-line text-foreground/85">{a.body}</p>}
      </div>
      {remove && <DeleteButton action={deleteAnnouncement.bind(null, a.id)} label="Delete message" />}
    </li>
  );
  return (
    <div className="grid items-start gap-6 lg:grid-cols-5">
      <Card title="Message your students" className="lg:col-span-2">
        <p className="-mt-2 mb-4 text-sm text-muted-foreground">{pupils.length ? `Goes to your ${pupils.length === 1 ? "one student" : `${pupils.length} students`}, and nobody else's.` : "You can send one once you have students."}</p>
        {pupils.length > 0 && (
          <ActionForm action={postAnnouncement.bind(null, true)} submitLabel="Send to my students" resetOnSuccess>
            <Field label="Title"><input name="title" required maxLength={140} className={inputClass} placeholder="Bring your scale books on Saturday" /></Field>
            <Field label="Details"><textarea name="body" rows={5} maxLength={4000} className={inputClass} /></Field>
          </ActionForm>
        )}
      </Card>
      <div className="space-y-6 lg:col-span-3">
        <Card title="Sent by you">{own.length ? <ul className="divide-y divide-border">{own.map((a) => item(a, true))}</ul> : <Empty>Nothing sent yet.</Empty>}</Card>
        {school.length > 0 && <Card title="From the school, to everyone"><ul className="divide-y divide-border">{school.map((a) => item(a, false))}</ul></Card>}
      </div>
    </div>
  );
}
