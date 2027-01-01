import ActionForm from "@/components/portal/ActionForm";
import Toggle from "@/components/portal/Toggle";
import { Card, Empty, Field, inputClass } from "@/components/portal/ui";
import { emailSetup } from "@/lib/email/send";
import { EMAIL_GROUPS, isEmail, readEmailSettings } from "@/lib/email/settings";
import { requireAdmin } from "@/lib/portal/auth";
import { formatDateTime } from "@/lib/portal/format";
import { createServiceSupabase } from "@/lib/portal/supabase-server";
import { getSettings } from "@/lib/settings-server";
import { saveEmails, sendTest } from "./actions";

interface Logged { id: number; at: string; kind: string; recipient: string; subject: string; status: "sending" | "sent" | "failed"; error: string }

const STATUS = { sent: "Sent", sending: "Not confirmed", failed: "Failed" };

export default async function EmailsPage() {
  const { supabase, profile } = await requireAdmin();
  const since = new Date(new Date().getTime() - 86400000).toISOString();
  const [settings, log, day, school] = await Promise.all([
    supabase.from("email_settings").select("data").eq("id", 1).maybeSingle(),
    supabase.from("email_log").select("*").order("id", { ascending: false }).limit(60),
    supabase.from("email_log").select("id", { count: "exact", head: true }).gte("at", since).eq("status", "sent"),
    getSettings(),
  ]);
  if (settings.error || !settings.data) {
    return <Card title="One more setup step"><p className="max-w-2xl text-muted-foreground">In Supabase, open <strong>SQL Editor &gt; New query</strong>, paste everything from <code>supabase/email.sql</code> and click <strong>Run</strong>. Then refresh this page.</p></Card>;
  }
  const { on, schoolTo } = readEmailSettings(settings.data.data);
  const { ready, sender } = emailSetup();
  const missing = [
    !process.env.BREVO_API_KEY && "BREVO_API_KEY",
    !isEmail(sender.email) && "EMAIL_FROM",
    !process.env.CRON_SECRET && "CRON_SECRET",
    !createServiceSupabase() && "SUPABASE_SERVICE_ROLE_KEY",
  ].filter((m) => typeof m === "string");
  const rows = (log.data ?? []) as Logged[];

  return (
    <div className="space-y-6">
      {missing.length > 0 && (
        <div className="rounded-2xl border border-brass/60 bg-brass/10 p-5">
          <p className="text-lg font-semibold">{missing.length === 1 && missing[0] === "CRON_SECRET" ? "Morning emails aren't connected yet" : "Emails aren't connected yet"}</p>
          <p className="mt-1 max-w-3xl text-foreground/80">Add {missing.map((m, i) => <span key={m}>{i > 0 && ", "}<code>{m}</code></span>)} where the website is hosted, then deploy again. The steps are in <code>supabase/SETUP.md</code>.</p>
        </div>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <Card title="What gets sent" className="lg:col-span-2">
          <ActionForm action={saveEmails} submitLabel="Save" className="space-y-6" footerClassName="flex flex-wrap items-center gap-4">
            <ul className="grid gap-x-10 md:grid-cols-2">
              {EMAIL_GROUPS.map(([name, label, hint]) => <li key={name} className="border-t border-border py-4"><Toggle name={name} label={label} hint={hint} on={on[name]} /></li>)}
            </ul>
            <Field label="Where the school's own emails go" hint={`Empty sends them to ${school.contact.email}, the address on the website.`}>
              <input type="email" name="schoolTo" maxLength={200} defaultValue={schoolTo} placeholder={school.contact.email} className={inputClass} />
            </Field>
          </ActionForm>
        </Card>
        <Card title="Try it">
          <p className="mb-4 text-muted-foreground">{ready ? <>Emails come from <strong className="font-semibold break-words text-foreground">{sender.email}</strong>. Send one to yourself at {profile.email}.</> : "You can send yourself a test once emails are connected."}</p>
          {ready && <ActionForm action={sendTest} submitLabel="Send me a test" quiet>{null}</ActionForm>}
          <p className="mt-5 border-t border-border pt-4 text-sm text-muted-foreground">{day.count ?? 0} sent in the last 24 hours, not counting sign-in codes. Those share Brevo&apos;s daily limit.</p>
        </Card>
      </div>
      <Card title="Sent lately">
        {rows.length === 0 ? <Empty>Nothing yet. Each email shows here with whether it went out.</Empty> : (
          <ul className="divide-y divide-border">
            {rows.map((r) => (
              <li key={r.id} className="grid gap-x-6 gap-y-0.5 py-3 sm:grid-cols-[1fr_auto]">
                <div className="min-w-0">
                  <p className="font-medium break-words">{r.subject}</p>
                  <p className="text-sm break-words text-muted-foreground">To {r.recipient}</p>
                  {r.error && <p className="text-sm text-red-600 dark:text-red-400">{r.error}</p>}
                </div>
                <p className="text-sm text-muted-foreground sm:text-right"><span className={r.status === "failed" ? "font-semibold text-red-600 dark:text-red-400" : "font-semibold text-foreground"}>{STATUS[r.status]}</span><br className="hidden sm:block" /> {formatDateTime(r.at)}</p>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 text-sm text-muted-foreground">Kept for 90 days, without the text. &quot;Sent&quot; means Brevo accepted it. Brevo&apos;s own log shows whether it was delivered.</p>
      </Card>
    </div>
  );
}
