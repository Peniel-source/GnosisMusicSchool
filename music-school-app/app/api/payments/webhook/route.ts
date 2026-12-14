import { getPaymentPlan } from "@/lib/payments";
import { checkPayment, isPaystackEnabled, isValidWebhookSignature, verifyTransaction } from "@/lib/paystack";

/**
 * POST /api/payments/webhook
 *
 * Paystack calls this after every payment, even if the payer closed the tab
 * before returning to the site. Set it in the Paystack dashboard under
 * Settings → API Keys & Webhooks → Webhook URL:
 *   https://<your-site>/api/payments/webhook
 *
 * On a confirmed payment it records a "payment" submission in Netlify Forms
 * (so the school gets an email and a list in the Netlify dashboard).
 * Paystack's own dashboard also keeps every transaction.
 */
export async function POST(request: Request) {
  if (!isPaystackEnabled()) return new Response("Payments disabled", { status: 503 });

  const raw = await request.text();
  if (!isValidWebhookSignature(raw, request.headers.get("x-paystack-signature"))) {
    return new Response("Invalid signature", { status: 401 });
  }

  let event: { event?: string; data?: { reference?: string } };
  try {
    event = JSON.parse(raw);
  } catch {
    return new Response("Bad JSON", { status: 400 });
  }

  // Only successful charges matter here; acknowledge everything else.
  if (event.event !== "charge.success" || !event.data?.reference) {
    return new Response("Ignored", { status: 200 });
  }

  try {
    // Don't trust the webhook body for the amount: ask Paystack again.
    const tx = await verifyTransaction(event.data.reference);
    const { paid, plan, meta } = checkPayment(tx, getPaymentPlan);
    console.log("[payments] webhook", tx.reference, paid ? "PAID" : `NOT PAID (${tx.status})`, plan?.id);
    if (paid && plan) {
      await recordInNetlifyForms({
        reference: tx.reference,
        plan: plan.label,
        amount: `GH₵${tx.amount / 100}`,
        channel: tx.channel,
        paidAt: tx.paid_at ?? "",
        payerName: String(meta.payerName ?? ""),
        email: tx.customer.email,
        phone: String(meta.phone ?? ""),
        studentName: String(meta.studentName ?? ""),
        instrument: String(meta.instrument ?? ""),
      });
    }
  } catch (err) {
    // A 5xx makes Paystack retry later, which is what we want if their API blipped.
    console.error("[payments] webhook handling failed", event.data.reference, err);
    return new Response("Retry later", { status: 500 });
  }

  return new Response("OK", { status: 200 });
}

/** Best effort: a Netlify Forms outage must not make Paystack retry forever. */
async function recordInNetlifyForms(fields: Record<string, string>) {
  // Netlify sets URL to the site's main address on deploys and in functions.
  const site = process.env.URL;
  if (!site) return;
  try {
    const body = new URLSearchParams({ "form-name": "payment", ...fields });
    const res = await fetch(new URL("/__forms.html", site), {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });
    if (!res.ok) console.error("[payments] Netlify Forms record failed", res.status);
  } catch (err) {
    console.error("[payments] Netlify Forms record failed", err);
  }
}
