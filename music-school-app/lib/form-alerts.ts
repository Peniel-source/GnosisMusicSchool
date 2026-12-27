/**
 * Emails the school when someone sends a website form. Called by app/api/forms
 * after the submission is saved, so a failed email never loses a form: it is
 * logged here and the submission is still in Admin > Website forms.
 *
 * Emails go through Brevo's API. Alerts are OFF until all three are set in
 * Vercel (Project > Settings > Environment Variables) and the site is
 * redeployed. Steps are in supabase/SETUP.md.
 *   BREVO_API_KEY       an API key from Brevo (server only, keep it secret!)
 *   FORM_ALERT_TO       who gets the alerts; separate several with commas
 *   FORM_ALERT_FROM     a sender address verified in Brevo
 */
import { FORM_LABELS, fieldLabel, submissionSummary, type FormName } from "@/lib/portal/forms";
import { site } from "@/lib/site";

const BREVO_URL = "https://api.brevo.com/v3/smtp/email";
const EMAIL = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/;

export async function sendFormAlert(formName: FormName, data: Record<string, string>, adminUrl: string): Promise<void> {
  const apiKey = (process.env.BREVO_API_KEY ?? "").trim();
  const from = (process.env.FORM_ALERT_FROM ?? "").trim();
  const to = (process.env.FORM_ALERT_TO ?? "").split(",").map((email) => email.trim()).filter(Boolean);
  if (!apiKey || !from || to.length === 0) {
    console.warn("Form alert not sent: BREVO_API_KEY, FORM_ALERT_TO and FORM_ALERT_FROM must all be set.");
    return;
  }

  const label = FORM_LABELS[formName];
  const summary = submissionSummary({ data }).replace(/\s+/g, " ");
  const lines = Object.entries(data).map(([key, value]) => `${fieldLabel(key)}: ${value}`);
  const canReply = EMAIL.test(data.email ?? "");

  try {
    const res = await fetch(BREVO_URL, {
      method: "POST",
      headers: { "api-key": apiKey, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        sender: { email: from, name: `${site.name} website` },
        to: to.map((email) => ({ email })),
        // Pressing Reply answers the person who filled in the form.
        ...(canReply ? { replyTo: { email: data.email } } : {}),
        subject: `Website form: ${label}${summary ? ` (${summary})` : ""}`.slice(0, 200),
        // Plain text on purpose: visitors' answers can't add formatting or hidden links.
        textContent: [
          `New website form: ${label}`,
          lines.join("\n"),
          `See all forms: ${adminUrl}`,
          ...(canReply ? ["Reply to this email to answer them directly."] : []),
        ].join("\n\n"),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) console.error("Form alert email failed:", res.status, (await res.text()).slice(0, 500));
  } catch (err) {
    console.error("Form alert email failed:", err instanceof Error ? err.message : err);
  }
}
