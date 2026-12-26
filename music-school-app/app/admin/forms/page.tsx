import Link from "next/link";
import { Mail, Phone, UserPlus } from "lucide-react";
import { requireAdmin } from "@/lib/portal/auth";
import { Card, Empty, ghostButtonClass } from "@/components/portal/ui";
import { FORM_LABELS, FORM_NAMES, addStudentHref, getSubmissions } from "@/lib/portal/forms";
import { formatDateTime } from "@/lib/portal/format";
import SubmissionActions from "./SubmissionActions";

// Fields shown in the card header or as buttons, so not repeated in the list.
const HIDDEN_KEYS = new Set(["email", "phone"]);

function label(key: string) {
  const spaced = key.replace(/([A-Z])/g, " $1").replace(/-/g, " ").toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function filterHref(form?: string, status?: string) {
  const params = new URLSearchParams();
  if (form) params.set("form", form);
  if (status) params.set("status", status);
  const q = params.toString();
  return q ? `/admin/forms?${q}` : "/admin/forms";
}

function Pill({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors ${
        active ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:text-foreground"
      }`}
    >
      {children}
    </Link>
  );
}

export default async function FormsPage({ searchParams }: { searchParams: Promise<{ form?: string; status?: string }> }) {
  const { supabase } = await requireAdmin();
  const params = await searchParams;
  const form = FORM_NAMES.includes(params.form as never) ? params.form : undefined;
  const status = params.status === "new" || params.status === "handled" ? params.status : undefined;
  const { submissions, error } = await getSubmissions(supabase, { form, status, limit: 200 });

  if (error === "not-set-up") {
    return (
      <Card title="One more step to see website forms here">
        <div className="text-sm text-muted-foreground space-y-2 max-w-2xl">
          <p>Registrations, trial bookings, contact messages and RSVPs can be saved here, but the database table for them isn&apos;t there yet.</p>
          <ol className="list-decimal pl-5 space-y-1">
            <li>In Supabase, open <strong>SQL Editor &gt; New query</strong>.</li>
            <li>Paste everything from <code>supabase/forms.sql</code> in the website code and click <strong>Run</strong>.</li>
            <li>Refresh this page.</li>
          </ol>
          <p>Until then, submissions still reach Netlify under the site&apos;s Forms tab.</p>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Pill href={filterHref(undefined, status)} active={!form}>All forms</Pill>
        {FORM_NAMES.filter((f) => f !== "payment").map((f) => (
          <Pill key={f} href={filterHref(f, status)} active={form === f}>{FORM_LABELS[f]}</Pill>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <Pill href={filterHref(form, undefined)} active={!status}>Everything</Pill>
        <Pill href={filterHref(form, "new")} active={status === "new"}>New</Pill>
        <Pill href={filterHref(form, "handled")} active={status === "handled"}>Handled</Pill>
      </div>

      {error && <Card><Empty>Couldn&apos;t load forms: {error}</Empty></Card>}
      {!error && submissions.length === 0 && (
        <Card><Empty>{form || status ? "Nothing matches this filter." : "No submissions yet. New ones appear here as soon as someone sends a form on the website."}</Empty></Card>
      )}

      {submissions.map((s) => {
        const d = s.data;
        const canAdd = s.form_name === "registration" || s.form_name === "trial-booking";
        return (
          <Card
            key={s.id}
            className={s.status === "new" ? "border-primary/40" : "opacity-80"}
            title={
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                {s.status === "new" && <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary-foreground">New</span>}
                {FORM_LABELS[s.form_name] ?? s.form_name}
                <span className="text-sm font-normal text-muted-foreground">· {formatDateTime(s.created_at)}</span>
              </span>
            }
            action={<SubmissionActions id={s.id} status={s.status} />}
          >
            <div className="flex flex-wrap gap-2 mb-4">
              {d.phone && (
                <a href={`tel:${d.phone.replace(/[^\d+]/g, "")}`} className={ghostButtonClass}>
                  <Phone className="w-3.5 h-3.5" /> {d.phone}
                </a>
              )}
              {d.email && (
                <a href={`mailto:${d.email}`} className={ghostButtonClass}>
                  <Mail className="w-3.5 h-3.5" /> {d.email}
                </a>
              )}
              {canAdd && (
                <Link href={addStudentHref(s)} className={ghostButtonClass}>
                  <UserPlus className="w-3.5 h-3.5" /> Add as student
                </Link>
              )}
            </div>
            <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2 text-sm">
              {Object.entries(d)
                .filter(([k]) => !HIDDEN_KEYS.has(k))
                .map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label(k)}</dt>
                    <dd className="text-foreground whitespace-pre-line break-words">{v}</dd>
                  </div>
                ))}
            </dl>
          </Card>
        );
      })}
    </div>
  );
}
