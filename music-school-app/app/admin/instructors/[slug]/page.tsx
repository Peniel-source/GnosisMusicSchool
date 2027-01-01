import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { requireAdmin } from "@/lib/portal/auth";
import { Card, Field, inputClass } from "@/components/portal/ui";
import ActionForm from "@/components/portal/ActionForm";
import DeleteButton from "@/components/portal/DeleteButton";
import PhotoField from "@/components/portal/PhotoField";
import { BOOKABLE_INSTRUMENTS } from "@/lib/instructors";
import { roadmapOptions } from "@/lib/portal/progress";
import type { InstructorRow } from "@/lib/instructors-server";
import Image from "next/image";
import { formatDate } from "@/lib/portal/format";
import { listAssignments } from "@/lib/portal/people";
import { safeChanges, type ProfileEdit } from "@/lib/portal/profile-edits";
import { approveEdit, declineEdit, deleteInstructor, updateInstructor } from "../actions";

const chip =
  "inline-flex items-center gap-2 rounded-full border border-border px-3 py-1.5 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/10";

export default async function EditInstructorPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ new?: string }>;
}) {
  const { supabase } = await requireAdmin();
  const { slug } = await params;
  const { new: isNew } = await searchParams;
  const [{ data }, waiting, students] = await Promise.all([
    supabase.from("instructors").select("*").eq("slug", slug).maybeSingle(),
    supabase.from("instructor_edits").select("*").eq("instructor", slug).maybeSingle(),
    listAssignments(supabase, { instructor: slug }),
  ]);
  const edit = waiting.data as ProfileEdit | null;
  const row = data as InstructorRow | null;
  if (!row) notFound();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin/instructors" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="w-4 h-4" /> All instructors
        </Link>
        {row.visible && (
          <Link href={`/instructors/${row.slug}`} target="_blank" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
            View profile on the website <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>
      {isNew && (
        <p className="rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm text-foreground">
          {row.name} was added and is hidden for now. Add a photo and bio, tick &ldquo;Show on website&rdquo;, then save.
        </p>
      )}

      {edit && edit.declined === null && <Suggested row={row} edit={edit} />}

      <ActionForm key={row.updated_at} action={updateInstructor.bind(null, row.slug)} submitLabel="Save changes" className="grid gap-6 lg:grid-cols-5 items-start"
        footerClassName="lg:col-span-5 flex flex-wrap items-center justify-end gap-4"
      >
        <Card title="Photos" className="lg:col-span-2 lg:row-span-2 space-y-6">
          <PhotoField
            slug={row.slug}
            name="image"
            positionName="image_position"
            label="Portrait (homepage slider and profile page)"
            hint="A clear head-and-shoulders photo works best. Large photos are shrunk automatically."
            defaultValue={row.image}
            defaultPosition={row.image_position}
          />
          <PhotoField
            slug={row.slug}
            name="card_image"
            label="About page card (optional)"
            defaultValue={row.card_image}
            allowEmpty
          />
        </Card>

        <Card title="Profile" className="lg:col-span-3 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Full name">
              <input name="name" required maxLength={120} defaultValue={row.name} className={inputClass} />
            </Field>
            <Field label="Short name" hint={'Used on buttons, e.g. "Book with Dr. Elisha"'}>
              <input name="short_name" maxLength={60} defaultValue={row.short_name} className={inputClass} />
            </Field>
            <Field label="Role">
              <input name="role" maxLength={120} defaultValue={row.role} className={inputClass} placeholder="Piano Instructor" />
            </Field>
            <Field label="Teaches (label)">
              <input name="instrument" maxLength={80} defaultValue={row.instrument} className={inputClass} placeholder="Piano & Voicing" />
            </Field>
          </div>
          <Field label="Bio">
            <textarea name="bio" rows={7} maxLength={3000} defaultValue={row.bio} className={inputClass} />
          </Field>
          <Field label="Highlights" hint="Up to 6, separated by commas, e.g. ABRSM Grade 5, 15+ Years">
            <input name="tags" maxLength={300} defaultValue={row.tags.join(", ")} className={inputClass} />
          </Field>
        </Card>

        <Card title="Lessons and website" className="lg:col-span-3 space-y-4">
          <fieldset>
            <legend className="block text-sm font-medium text-foreground mb-1.5">
              Trial lessons they can take (booking form)
            </legend>
            <div className="flex flex-wrap gap-2">
              {BOOKABLE_INSTRUMENTS.map((t) => (
                <label key={t} className={chip}>
                  <input type="checkbox" name="teaches" value={t} defaultChecked={row.teaches.includes(t)} className="accent-[var(--primary)]" />
                  {t}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="block text-sm font-medium text-foreground mb-1.5">Roadmaps linked from their profile</legend>
            <div className="flex flex-wrap gap-2">
              {roadmapOptions.map((r) => (
                <label key={r.slug} className={chip}>
                  <input type="checkbox" name="roadmaps" value={r.slug} defaultChecked={row.roadmaps.includes(r.slug)} className="accent-[var(--primary)]" />
                  {r.label}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-3 sm:grid-cols-2 items-end">
            <Field label="Order on the website" hint="Lower numbers come first">
              <input type="number" name="sort_order" min={0} max={9999} defaultValue={row.sort_order} className={inputClass} />
            </Field>
            <label className="flex items-center gap-2 pb-3 text-sm font-medium text-foreground">
              <input type="checkbox" name="visible" defaultChecked={row.visible} className="accent-[var(--primary)] h-4 w-4" />
              Show on website
            </label>
          </div>
        </Card>
      </ActionForm>

      <div className="flex items-center justify-end gap-2 text-sm text-muted-foreground">
        {students.length > 0 ? (
          <p>{row.name} still teaches {new Set(students.map((s) => s.student_id)).size === 1 ? "a student" : `${new Set(students.map((s) => s.student_id)).size} students`}. To remove them, first <Link href="/admin/access" className="font-semibold text-primary hover:underline">hand their students over</Link>.</p>
        ) : (
          <>Remove {row.name} completely <DeleteButton action={deleteInstructor.bind(null, row.slug)} label="Delete instructor" /></>
        )}
      </div>
    </div>
  );
}

/** What the instructor wants to change, beside how it is now. */
function Suggested({ row, edit }: { row: InstructorRow; edit: ProfileEdit }) {
  const next = safeChanges(edit.changes);
  const photo = next.image || next.image_position ? { src: next.image ?? row.image, at: next.image_position ?? row.image_position } : null;
  const face = (src: string, at: string, alt: string) => (
    <div className="relative h-52 w-40 overflow-hidden rounded-xl"><Image src={src} alt={alt} fill sizes="160px" className="object-cover" style={{ objectPosition: at }} /></div>
  );
  const rows = [
    photo && { label: "Photo", now: face(row.image, row.image_position, "Photo now"), then: face(photo.src, photo.at, "Suggested photo") },
    next.bio !== undefined && { label: "Bio", now: <p className="whitespace-pre-line">{row.bio || "Empty"}</p>, then: <p className="whitespace-pre-line">{next.bio || "Empty"}</p> },
    next.tags && { label: "Highlights", now: row.tags.join(", ") || "None", then: next.tags.join(", ") || "None" },
  ].filter((r) => !!r);
  return (
    <section className="rounded-2xl border-2 border-brass bg-surface p-5 sm:p-7">
      <h2 className="text-2xl font-semibold tracking-tight">{row.name} would like to change their profile</h2>
      <p className="mt-1 text-muted-foreground">Sent {formatDate(edit.submitted_at)}. Nothing changes on the website until you approve it.</p>
      <div className="mt-6 space-y-6">
        {rows.map((r) => (
          <div key={r.label} className="grid gap-4 md:grid-cols-2">
            <div className="text-muted-foreground"><p className="mb-1.5 text-sm">{r.label} now</p>{r.now}</div>
            <div><p className="mb-1.5 text-sm font-semibold text-primary">{r.label} after</p>{r.then}</div>
          </div>
        ))}
      </div>
      <div className="mt-7 flex flex-wrap items-end justify-between gap-5 border-t border-border pt-5">
        <ActionForm action={approveEdit.bind(null, row.slug)} submitLabel="Approve and publish"><span className="sr-only">Approve</span></ActionForm>
        <ActionForm action={declineEdit.bind(null, row.slug)} submitLabel="Decline" quiet className="flex flex-wrap items-end gap-3 sm:[&_input]:w-80" footerClassName="flex items-center gap-3">
          <Field label="Reason, if you decline"><input name="reason" maxLength={500} className={inputClass} placeholder="Please use a brighter photo" /></Field>
        </ActionForm>
      </div>
    </section>
  );
}
