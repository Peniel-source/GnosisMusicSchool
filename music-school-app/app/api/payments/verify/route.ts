import type { NextRequest } from "next/server";
import { getPaymentPlan } from "@/lib/payments";
import { checkPayment, isPaystackEnabled, verifyTransaction } from "@/lib/paystack";

/**
 * GET /api/payments/verify?reference=GNS-...
 * Asks Paystack directly whether the payment went through. The /pay/callback
 * page calls this; the result never depends on what the browser claims.
 */
export async function GET(request: NextRequest) {
  if (!isPaystackEnabled()) {
    return Response.json({ error: "Online payment isn't switched on yet." }, { status: 503 });
  }

  const reference = request.nextUrl.searchParams.get("reference")?.trim() ?? "";
  if (!/^[A-Za-z0-9._=-]{6,100}$/.test(reference)) {
    return Response.json({ error: "Missing or invalid payment reference." }, { status: 400 });
  }

  try {
    const tx = await verifyTransaction(reference);
    const { paid, plan, meta } = checkPayment(tx, getPaymentPlan);
    return Response.json(
      {
        paid,
        status: paid ? "success" : tx.status,
        reference: tx.reference,
        amount: tx.amount / 100,
        currency: tx.currency,
        channel: tx.channel,
        paidAt: tx.paid_at,
        plan: plan?.label ?? null,
        payerName: meta.payerName ?? null,
        message: tx.gateway_response,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    console.error("[payments] verify failed", reference, err);
    return Response.json({ error: "We couldn't check this payment yet." }, { status: 502 });
  }
}
