import ActionForm from "@/components/portal/ActionForm";
import DeleteButton from "@/components/portal/DeleteButton";
import { Card, inputClass } from "@/components/portal/ui";
import { formatDate } from "@/lib/portal/format";
import { addNote, deleteNote } from "@/lib/portal/staff-actions";
import type { Profile, StudentNote } from "@/lib/portal/types";

/** Staff notes about a student, which the student can never see. */
export default function Notes({ studentId, notes, me }: { studentId: string; notes: StudentNote[]; me: Profile }) {
  const admin = me.role === "admin";
  return (
    <Card title="Private notes">
      <p className="-mt-2 mb-4 text-sm text-muted-foreground">Seen by the school and this student&apos;s instructors. Never by the student.</p>
      <ActionForm action={addNote.bind(null, studentId)} submitLabel="Save note" resetOnSuccess className="space-y-3">
        <textarea name="body" rows={2} required maxLength={4000} aria-label="New private note" placeholder="What to remember for next time" className={inputClass} />
        {admin && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="office_only" className="h-4 w-4 accent-[var(--primary)]" /> Office only, hide from instructors
          </label>
        )}
      </ActionForm>
      {notes.length > 0 && (
        <ul className="mt-5 divide-y divide-border border-t border-border">
          {notes.map((n) => (
            <li key={n.id} className="flex items-start justify-between gap-3 py-3">
              <div>
                <p className="whitespace-pre-line text-foreground">{n.body}</p>
                <p className="mt-1 text-sm text-muted-foreground">{[n.author_name || "The school", formatDate(n.created_at), n.office_only && "office only"].filter(Boolean).join(", ")}</p>
              </div>
              {(admin || n.author_id === me.id) && <DeleteButton action={deleteNote.bind(null, n.id)} label="Delete note" />}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
