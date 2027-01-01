import Link from "next/link";
import Image from "next/image";
import { EyeOff } from "lucide-react";
import { requireAdmin } from "@/lib/portal/auth";
import { Card, Empty, Field, inputClass } from "@/components/portal/ui";
import ActionForm from "@/components/portal/ActionForm";
import type { InstructorRow } from "@/lib/instructors-server";
import { createInstructor } from "./actions";

export default async function InstructorsAdminPage() {
  const { supabase } = await requireAdmin();
  const [{ data, error }, edits] = await Promise.all([
    supabase.from("instructors").select("*").order("sort_order").order("name"),
    supabase.from("instructor_edits").select("instructor").is("declined", null),
  ]);
  const waiting = new Set((edits.data ?? []).map((e) => e.instructor as string));

  if (error) {
    return (
      <Card title="One more setup step">
        <div className="text-sm text-muted-foreground space-y-2 max-w-2xl">
          <p>
            The instructors table isn&apos;t in the database yet, so the website is still showing the built-in instructor list.
          </p>
          <p>
            In Supabase, open <strong>SQL Editor &gt; New query</strong>, paste everything from{" "}
            <code>music-school-app/supabase/instructors.sql</code>, and click <strong>Run</strong>. It copies the current
            instructors in, so nothing changes on the site until you edit them here.
          </p>
        </div>
      </Card>
    );
  }

  const rows = (data ?? []) as InstructorRow[];
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card title={`Instructors (${rows.length})`} className="lg:col-span-2">
        <p className="text-sm text-muted-foreground mb-4">
          Changes show on the homepage, About page, instructor profiles and booking form as soon as you save.
        </p>
        {rows.length === 0 ? (
          <Empty>No instructors yet.</Empty>
        ) : (
          <ul className="divide-y divide-border">
            {rows.map((r) => (
              <li key={r.slug}>
                <Link href={`/admin/instructors/${r.slug}`} className="flex items-center gap-4 py-3 -mx-2 px-2 rounded-lg hover:bg-muted/40">
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full border border-border">
                    <Image src={r.image} alt="" fill sizes="56px" className="object-cover" style={{ objectPosition: r.image_position }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-foreground truncate">{r.name}</p>
                    <p className="text-sm text-muted-foreground truncate">{r.role || "No role yet"}</p>
                  </div>
                  {waiting.has(r.slug) && <span className="rounded-full bg-brass px-3 py-1 text-sm font-semibold text-brass-foreground">Change to approve</span>}
                  {!r.visible && (
                    <span className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground">
                      <EyeOff className="w-3.5 h-3.5" /> Hidden
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card title="Add an instructor" className="h-fit">
        <p className="text-sm text-muted-foreground mb-4">They stay hidden from the website until you add a photo and bio and tick &ldquo;Show on website&rdquo;.</p>
        <ActionForm action={createInstructor} submitLabel="Add instructor">
          <Field label="Full name">
            <input name="name" required maxLength={120} className={inputClass} placeholder="Mr. Kwesi Mensah" />
          </Field>
        </ActionForm>
      </Card>
    </div>
  );
}
