import { requireAdmin } from "@/lib/portal/auth";
import { Card, Empty, Field, inputClass } from "@/components/portal/ui";
import ActionForm from "@/components/portal/ActionForm";
import DeleteButton from "@/components/portal/DeleteButton";
import { formatDate } from "@/lib/portal/format";
import type { Announcement } from "@/lib/portal/types";
import { listTeachers } from "@/lib/portal/people";
import { deleteAnnouncement, postAnnouncement } from "@/lib/portal/staff-actions";

export default async function AnnouncementsPage() {
  const { supabase } = await requireAdmin();
  const [{ data }, teachers] = await Promise.all([supabase.from("announcements").select("*").order("created_at", { ascending: false }), listTeachers(supabase)]);
  const announcements = (data ?? []) as Announcement[];

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <Card title="New announcement" className="lg:col-span-2 h-fit">
        <ActionForm action={postAnnouncement.bind(null, false)} submitLabel="Post to all students" resetOnSuccess>
          <Field label="Title">
            <input name="title" required maxLength={140} className={inputClass} placeholder="No classes on Saturday 21st" />
          </Field>
          <Field label="Details">
            <textarea name="body" rows={5} maxLength={4000} className={inputClass} />
          </Field>
        </ActionForm>
      </Card>
      <Card title="Posted" className="lg:col-span-3">
        {announcements.length === 0 ? (
          <Empty>Nothing posted yet.</Empty>
        ) : (
          <ul className="divide-y divide-border">
            {announcements.map((a) => (
              <li key={a.id} className="py-3 flex items-start gap-4">
                <div className="flex-1">
                  <p className="font-semibold text-foreground">{a.title}</p>
                  <p className="text-sm text-muted-foreground">{formatDate(a.created_at)}, to {a.instructor ? `${teachers.find((t) => t.slug === a.instructor)?.name ?? "one instructor"}'s students` : "everyone"}</p>
                  {a.body && <p className="text-sm text-muted-foreground mt-1 whitespace-pre-line">{a.body}</p>}
                </div>
                <DeleteButton action={deleteAnnouncement.bind(null, a.id)} label="Delete announcement" />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
