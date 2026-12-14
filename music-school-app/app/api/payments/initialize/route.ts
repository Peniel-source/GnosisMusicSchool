import type { NextRequest } from "next/server";
import { getPaymentPlan } from "@/lib/payments";
import { initializeTransaction, isPaystackEnabled, newReference } from "@/lib/paystack";

/**
 * POST /api/payments/initialize
 * Body: { plan, email, payerName, phone, studentName?, instrument? }
 * Returns: { url } — the Paystack checkout page to send the visitor to.
 */
export async function POST(request: NextRequest) {
  if (!isPaystackEnabled()) {
    return Response.json({ error: "Online payment isn't switched on yet." }, { status: 503 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  const str = (v: unknown, max = 120) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const plan = getPaymentPlan(str(body.plan));
  const email = str(body.email, 200);
  const payerName = str(body.payerName);
  const phone = str(body.phone, 30);

  if (!plan) return Response.json({ error: "Please choose what you're paying for." }, { status: 400 });
  if (!payerName) return Response.json({ error: "Please enter your name." }, { status: 400 });
  if (!/^\S+@\S+\.\S+$/.test(email))
    return Response.json({ error: "Please enter a valid email for your receipt." }, { status: 400 });
  if (phone.replace(/\D/g, "").length < 9)
    return Response.json({ error: "Please enter a phone number we can reach you on." }, { status: 400 });

  // Paystack sends the visitor back here after they pay (or cancel).
  const callbackUrl = new URL("/pay/callback", request.nextUrl.origin).toString();

  try {
    const { authorization_url } = await initializeTransaction({
      plan,
      email,
      reference: newReference(plan.id),
      callbackUrl,
      metadata: {
        plan: plan.id,
        payerName,
        phone,
        studentName: str(body.studentName),
        instrument: str(body.instrument, 40),
      },
    });
    return Response.json({ url: authorization_url });
  } catch (err) {
    console.error("[payments] initialize failed", err);
    return Response.json({ error: "We couldn't start the payment. Please try again in a moment." }, { status: 502 });
  }
}
