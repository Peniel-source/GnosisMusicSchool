import type { SupabaseClient } from "@supabase/supabase-js";
import { createServiceSupabase } from "@/lib/portal/supabase-server";
import { getSettings } from "@/lib/settings-server";
import { isEmail, readEmailSettings, type EmailGroup } from "./settings";
import { render, type Letter } from "./template";

/**
 * Sends the site's emails through Brevo, the service that also sends the sign-in
 * codes. Set on the website's host (see supabase/SETUP.md):
 *   BREVO_API_KEY   Brevo > SMTP & API > API keys
 *   EMAIL_FROM      a sender confirmed in Brevo, as Gnosis Music Academy <name@example.com>
 *
 * An email that can't go out never stops what caused it: problems end up in the
 * log under Control room > Emails.
 */
const ENDPOINT = () => process.env.EMAIL_API_URL || "https://api.brevo.com/v3/smtp/email";
const BATCH = 100;

export interface Mail extends Letter {
  /** What it is, in the log. */
  kind: string;
  /** The switch it belongs to. Without one it always goes out. */
  group?: EmailGroup;
  to: string;
  subject: string;
  /** Whose login this goes to, so their choice is respected. */
  profile?: string;
  /** Sent even to people who turned updates off. */
  essential?: boolean;
  replyTo?: string;
  /** Goes out once for this key, however often it is asked for. */
  once?: string;
}

export function emailSetup() {
  const from = (process.env.EMAIL_FROM ?? "").trim();
  const named = /^(.*)<([^<>]+)>$/.exec(from);
  const sender = { name: named?.[1].trim().replace(/^"|"$/g, "") || "Gnosis Music Academy", email: (named?.[2] ?? from).trim() };
  const key = (process.env.BREVO_API_KEY ?? "").trim();
  return { key, sender, ready: Boolean(key) && isEmail(sender.email) };
}

async function post(key: string, body: unknown): Promise<string> {
  try {
    const res = await fetch(ENDPOINT(), {
      method: "POST",
      headers: { "api-key": key, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
      cache: "no-store",
    });
    if (res.ok) return "";
    const answer = (await res.json().catch(() => null)) as { message?: string } | null;
    return (answer?.message || `Brevo answered ${res.status}`).slice(0, 300);
  } catch {
    return "Brevo couldn't be reached";
  }
}

/** Sends each email separately, so nobody sees who else got one. Returns how many went out. */
export async function send(mails: Mail[], db: SupabaseClient | null = createServiceSupabase()): Promise<{ sent: number; error: string }> {
  const { key, sender, ready } = emailSetup();
  if (!ready || !db || !mails.length) return { sent: 0, error: ready ? "" : "Email isn't set up yet." };
  try {
    const people = mails.flatMap((m) => (m.profile && !m.essential ? [m.profile] : []));
    const [settings, off, school] = await Promise.all([
      db.from("email_settings").select("data").eq("id", 1).maybeSingle(),
      people.length ? db.from("email_preferences").select("profile_id").eq("updates", false) : null,
      getSettings(),
    ]);
    if (settings.error) throw new Error(settings.error.message);
    const { on } = readEmailSettings(settings.data?.data);
    const declined = new Set((off?.data ?? []).map((r) => r.profile_id as string));
    const wanted = mails.filter((m) => (!m.group || on[m.group]) && isEmail(m.to) && (m.essential || !m.profile || !declined.has(m.profile)));

    let sent = 0, error = "";
    for (let i = 0; i < wanted.length; i += BATCH) {
      // Written first: the unique key lets only one run claim an email that goes once.
      const batch = wanted.slice(i, i + BATCH).map((m, n) => ({ ...m, key: m.once ?? `${crypto.randomUUID()}:${n}` }));
      const claimed = await db
        .from("email_log")
        .upsert(batch.map((m) => ({ kind: m.kind, recipient: m.to, subject: m.subject, once_key: m.key })), { onConflict: "once_key", ignoreDuplicates: true })
        .select("id, once_key");
      if (claimed.error) throw new Error(claimed.error.message);
      const mine = new Map(claimed.data.map((r) => [r.once_key as string, r.id as number]));
      const going = batch.filter((m) => mine.has(m.key));
      if (!going.length) continue;

      const versions = going.map((m) => {
        const { html, text } = render(m, school.contact.email);
        return { to: [{ email: m.to }], subject: m.subject, htmlContent: html, textContent: text, replyTo: { email: m.replyTo ?? school.contact.email } };
      });
      const [only] = versions;
      const problem = await post(key, versions.length === 1 ? { sender, ...only } : { sender, subject: only.subject, htmlContent: only.htmlContent, messageVersions: versions });
      // A failed one gives its key back, so a later run may try again.
      await db.from("email_log").update(problem ? { status: "failed", error: problem, once_key: null } : { status: "sent" }).in("id", [...mine.values()]);
      if (problem) error = problem;
      else sent += going.length;
    }
    return { sent, error };
  } catch (e) {
    const error = e instanceof Error ? e.message : "Unknown problem";
    console.error("Email not sent:", error);
    return { sent: 0, error };
  }
}
