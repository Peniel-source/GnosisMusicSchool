import Link from "next/link";
import { ExternalLink } from "lucide-react";
import EmailChoice from "@/components/portal/EmailChoice";
import ActionForm from "@/components/portal/ActionForm";
import DeleteButton from "@/components/portal/DeleteButton";
import PhotoField from "@/components/portal/PhotoField";
import { Card, Empty, Field, inputClass } from "@/components/portal/ui";
import type { InstructorRow } from "@/lib/instructors-server";
import { requireInstructor } from "@/lib/portal/auth";
import { formatDate } from "@/lib/portal/format";
import { safeChanges, type ProfileEdit } from "@/lib/portal/profile-edits";
import { suggestProfile, withdrawProfile } from "../actions";

export default async function MyProfilePage() {
  const { supabase, slug } = await requireInstructor();
  if (!slug) return null;
  const [profile, waiting] = await Promise.all([
    supabase.from("instructors").select("*").eq("slug", slug).maybeSingle(),
    supabase.from("instructor_edits").select("*").eq("instructor", slug).maybeSingle(),
  ]);
  const row = profile.data as InstructorRow | null;
  const edit = waiting.data as ProfileEdit | null;
  if (!row) return <Card title="My profile"><Empty>Your profile couldn&apos;t be found. Ask the school to check it under Instructors.</Empty></Card>;
  // Carry on from what was suggested last, so nothing has to be typed twice.
  const shown = { ...row, ...(edit && safeChanges(edit.changes)) };

  return (
    <div className="space-y-6">
      {edit && (
        <div className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-5 ${edit.declined === null ? "border-brass/60 bg-brass/10" : "border-border bg-muted/50"}`}>
          <div>
            <p className="text-lg font-semibold">{edit.declined === null ? "Waiting for the school to approve" : "The school said no to your last change"}</p>
            <p className="text-foreground/80">{edit.declined === null ? `Sent ${formatDate(edit.submitted_at)}. The website still shows your old profile.` : edit.declined || "No reason was given. You can change it and send it again."}</p>
          </div>
          <span className="flex items-center gap-1 text-sm text-muted-foreground">Take it back <DeleteButton action={withdrawProfile} label="Take the change back" /></span>
        </div>
      )}
      <ActionForm key={edit?.submitted_at ?? "live"} action={suggestProfile} submitLabel="Send to the school for approval" className="grid items-start gap-6 lg:grid-cols-5" footerClassName="flex flex-wrap items-center justify-end gap-4 lg:col-span-5">
        <Card title="Photo" className="lg:col-span-2">
          <PhotoField slug={slug} name="image" positionName="image_position" label="On the homepage and your profile page" hint="A clear head-and-shoulders photo works best. Large photos are shrunk automatically." defaultValue={shown.image} defaultPosition={shown.image_position} />
        </Card>
        <Card title={row.name} className="space-y-4 lg:col-span-3" action={row.visible && <Link href={`/instructors/${slug}`} target="_blank" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary">See it on the website <ExternalLink className="h-3.5 w-3.5" /></Link>}>
          <Field label="Bio"><textarea name="bio" rows={9} maxLength={3000} defaultValue={shown.bio} className={inputClass} /></Field>
          <Field label="Highlights" hint="Up to 6, separated by commas, such as: ABRSM Grade 5, 15+ years"><input name="tags" maxLength={300} defaultValue={shown.tags.join(", ")} className={inputClass} /></Field>
          <p className="text-sm text-muted-foreground">Your name, role and instruments are set by the school.</p>
        </Card>
      </ActionForm>
      <EmailChoice />
    </div>
  );
}
