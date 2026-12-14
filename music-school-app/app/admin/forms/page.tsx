import Link from "next/link";
import { UserPlus } from "lucide-react";
import { requireAdmin } from "@/lib/portal/auth";
import { Card, Empty, ghostButtonClass } from "@/components/portal/ui";
import { addStudentHref, getSubmissions } from "@/lib/portal/netlify";
import { formatDateTime } from "@/lib/portal/format";

const FORM_LABELS: Record<string, string> = {
  registration: "Registration",
  "trial-booking": "Trial booking",
  contact: "Contact",
  "event-rsvp": "Event RSVP",
  payment: "Payment",
};

export default async function FormsPage({ searchParams }: { searchParams: Promise<{ form?: string }> }) {
  await requireAdmin();
  const { form } = await searchParams;
  const { submissions, error } = await getSubmissions(100);

  if (error === "not-configured") {
    return (
      <Card title="Connect Netlify to see form submissions here">
        <div className="text-sm text-muted-foreground space-y-2 max-w-2xl">
          <p>Registrations, trial bookings, contact messages and RSVPs are stored by Netlify. To list them here:</p>
          <ol className="list-decimal pl-5 space-y-1">
            <li>In Netlify, open your avatar &gt; User settings &gt; Applications &gt; Personal access tokens, and create a token.</li>
            <li>In the site&apos;s Environment variables, add <code>NETLIFY_API_TOKEN</code> with that token.</li>
            <li>Redeploy the site.</li>
          </ol>
          <p>Until then you can see them in Netlify under the site&apos;s Forms tab.</p>
        </div>
      </Card>
    );
  }

  const forms = [...new Set(submissions.map((s) => s.form_name))];
  const shown = form ? submissions.filter((s) => s.form_name === form) : submissions;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {[undefined, ...forms].map((f) => (
          <Link
            key={f ?? "all"}
            href={f ? `/admin/forms?form=${f}` : "/admin/forms"}
            className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${
              f === form ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:text-foreground"
            }`}
          >
            {f ? FORM_LABELS[f] ?? f : "All"}
          </Link>
        ))}
      </div>
      {error && <Card><Empty>Couldn&apos;t load forms: {error}</Empty></Card>}
      {!error && shown.length === 0 && <Card><Empty>No submissions yet.</Empty></Card>}
      {shown.map((s) => (
        <Card
          key={s.id}
          title={<span>{FORM_LABELS[s.form_name] ?? s.form_name} <span className="text-sm font-normal text-muted-foreground">· {formatDateTime(s.created_at)}</span></span>}
          action={
            (s.form_name === "registration" || s.form_name === "trial-booking") && (
              <Link href={addStudentHref(s)} className={ghostButtonClass}>
                <UserPlus className="w-3.5 h-3.5" /> Add as student
              </Link>
            )
          }
        >
          <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2 text-sm">
            {Object.entries(s.data).map(([k, v]) => (
              <div key={k}>
                <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{k.replace(/([A-Z])/g, " $1")}</dt>
                <dd className="text-foreground whitespace-pre-line break-words">{v}</dd>
              </div>
            ))}
          </dl>
        </Card>
      ))}
    </div>
  );
}
