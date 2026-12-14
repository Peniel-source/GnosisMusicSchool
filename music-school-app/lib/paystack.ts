/**
 * Server-only helpers for Paystack (https://paystack.com/gh).
 *
 * Only import this from route handlers and server components: it reads
 * PAYSTACK_SECRET_KEY, which must never reach the browser.
 *
 * With no key set, isPaystackEnabled() is false, the /pay page shows a
 * "pay at the school" fallback and the API routes answer 503.
 */
import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import type { PaymentPlan } from "./payments";

const API = "https://api.paystack.co";

function secretKey(): string | undefined {
  const key = process.env.PAYSTACK_SECRET_KEY?.trim();
  return key && key.startsWith("sk_") ? key : undefined;
}

export function isPaystackEnabled(): boolean {
  return Boolean(secretKey());
}

/** True when the key is a Paystack test key (sk_test_...): no real money moves. */
export function isPaystackTestMode(): boolean {
  return secretKey()?.startsWith("sk_test_") ?? false;
}

/** Paystack counts GH₵ in pesewas. */
export function toPesewas(cedis: number): number {
  return Math.round(cedis * 100);
}

export function newReference(planId: string): string {
  return `GNS-${planId}-${Date.now().toString(36)}-${randomBytes(4).toString("hex")}`.toUpperCase();
}

type PaystackEnvelope<T> = { status: boolean; message: string; data: T };

async function paystack<T>(path: string, init?: RequestInit): Promise<PaystackEnvelope<T>> {
  const key = secretKey();
  if (!key) throw new Error("Paystack is not configured");
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      ...init?.headers,
    },
    cache: "no-store",
  });
  const body = (await res.json().catch(() => null)) as PaystackEnvelope<T> | null;
  if (!res.ok || !body?.status) {
    throw new Error(`Paystack ${path} failed (${res.status}): ${body?.message ?? "no response body"}`);
  }
  return body;
}

export type PaymentMetadata = {
  plan: string;
  payerName: string;
  phone: string;
  studentName: string;
  instrument: string;
};

export async function initializeTransaction(opts: {
  plan: PaymentPlan;
  email: string;
  reference: string;
  callbackUrl: string;
  metadata: PaymentMetadata;
}): Promise<{ authorization_url: string; reference: string }> {
  const { data } = await paystack<{ authorization_url: string; access_code: string; reference: string }>(
    "/transaction/initialize",
    {
      method: "POST",
      body: JSON.stringify({
        email: opts.email,
        amount: String(toPesewas(opts.plan.amount)),
        currency: "GHS",
        reference: opts.reference,
        callback_url: opts.callbackUrl,
        // Mobile Money (MTN, Telecel, AirtelTigo) first, cards as a backup.
        channels: ["mobile_money", "card"],
        metadata: {
          ...opts.metadata,
          custom_fields: [
            { display_name: "Paying for", variable_name: "plan", value: opts.plan.label },
            { display_name: "Payer", variable_name: "payer_name", value: opts.metadata.payerName },
            { display_name: "Phone", variable_name: "phone", value: opts.metadata.phone },
            { display_name: "Student", variable_name: "student_name", value: opts.metadata.studentName || "-" },
            { display_name: "Instrument", variable_name: "instrument", value: opts.metadata.instrument || "-" },
          ],
        },
      }),
    },
  );
  return data;
}

export type VerifiedTransaction = {
  status: string; // "success", "failed", "abandoned", "ongoing", ...
  reference: string;
  amount: number; // pesewas
  currency: string;
  channel: string;
  paid_at: string | null;
  gateway_response: string;
  customer: { email: string };
  metadata: Partial<PaymentMetadata> | string | null;
};

export async function verifyTransaction(reference: string): Promise<VerifiedTransaction> {
  const { data } = await paystack<VerifiedTransaction>(`/transaction/verify/${encodeURIComponent(reference)}`);
  return data;
}

/**
 * Checks the x-paystack-signature header: an HMAC-SHA512 of the raw request
 * body, signed with the secret key. Anything that fails this didn't come
 * from Paystack.
 */
export function isValidWebhookSignature(rawBody: string, signature: string | null): boolean {
  const key = secretKey();
  if (!key || !signature) return false;
  const expected = createHmac("sha512", key).update(rawBody).digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * A payment only counts when Paystack says "success" AND the amount and
 * currency match the plan it was for, so a tampered or partial payment is
 * never shown as paid.
 */
export function checkPayment(tx: VerifiedTransaction, getPlan: (id: string) => PaymentPlan | undefined) {
  const meta = typeof tx.metadata === "object" && tx.metadata ? tx.metadata : {};
  const plan = getPlan(String(meta.plan ?? ""));
  const paid =
    tx.status === "success" &&
    tx.currency === "GHS" &&
    plan !== undefined &&
    tx.amount === toPesewas(plan.amount);
  return { paid, plan, meta };
}
