"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, CreditCard, Loader2, Lock, Smartphone, FlaskConical } from "lucide-react";
import { PAYMENT_INSTRUMENTS, PAYMENT_PLANS, getPaymentPlan, type PaymentPlanId } from "@/lib/payments";
import { SCHOOL_EMAIL, SCHOOL_PHONE_DISPLAY } from "@/lib/submitForm";

const inputClass =
  "w-full bg-background border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/30 transition-colors";
const labelClass = "block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5";

type Props = {
  enabled: boolean;
  testMode: boolean;
  initial: {
    plan: PaymentPlanId | "";
    payerName: string;
    email: string;
    phone: string;
    studentName: string;
    instrument: string;
  };
};

export default function PayForm({ enabled, testMode, initial }: Props) {
  const [form, setForm] = useState(initial);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const plan = getPaymentPlan(form.plan);

  function update<K extends keyof typeof form>(field: K, value: (typeof form)[K]) {
    setForm((p) => ({ ...p, [field]: value }));
  }

  function validate(): string | null {
    if (!plan) return "Please choose what you're paying for.";
    if (!form.payerName.trim()) return "Please enter your name.";
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) return "Please enter a valid email. Paystack sends your receipt there.";
    if (form.phone.replace(/\D/g, "").length < 9) return "Please enter a phone number we can reach you on.";
    return null;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const problem = validate();
    setError(problem);
    if (problem) return;

    setSending(true);
    try {
      const res = await fetch("/api/payments/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error || "Payment could not start.");
      // Off to Paystack's secure checkout; it sends the payer back to /pay/callback.
      window.location.assign(data.url);
    } catch (err) {
      setError(
        `${err instanceof Error ? err.message : "Payment could not start."} If it keeps happening, call ${SCHOOL_PHONE_DISPLAY}.`,
      );
      setSending(false);
    }
  }

  if (!enabled) {
    return (
      <div className="bg-surface border border-border rounded-2xl p-8 text-center">
        <div className="w-16 h-16 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center mx-auto mb-5">
          <Smartphone className="w-8 h-8 text-primary" />
        </div>
        <h2 className="font-heading font-bold text-2xl text-foreground mb-3">Online payment is coming soon</h2>
        <p className="text-muted-foreground max-w-md mx-auto mb-6 leading-relaxed">
          For now, please pay at the studio or ask us for Mobile Money details. Call or WhatsApp{" "}
          <strong className="text-foreground">{SCHOOL_PHONE_DISPLAY}</strong>, or email{" "}
          <a className="text-primary underline underline-offset-2" href={`mailto:${SCHOOL_EMAIL}`}>
            {SCHOOL_EMAIL}
          </a>
          .
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link href="/registration" className="inline-flex justify-center bg-primary text-primary-foreground font-bold px-7 py-3 rounded-full hover:opacity-90 transition-all text-sm">
            Enrol now
          </Link>
          <Link href="/contact" className="inline-flex justify-center border border-primary/50 text-primary font-bold px-7 py-3 rounded-full hover:bg-primary/10 transition-all text-sm">
            Contact us
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="bg-surface border border-border rounded-2xl p-6 sm:p-8 space-y-8">
      {testMode && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-700 dark:text-amber-300">
          <FlaskConical className="w-4 h-4 mt-0.5 shrink-0" />
          <span>
            <strong>Test mode.</strong>{" "}No real money moves. Use Paystack&apos;s test Mobile Money number or test card on
            the checkout page.
          </span>
        </div>
      )}

      <fieldset>
        <legend className={labelClass}>What are you paying for?</legend>
        <div className="grid gap-3 mt-2">
          {PAYMENT_PLANS.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={form.plan === p.id}
              onClick={() => update("plan", p.id)}
              className={`flex items-center justify-between gap-4 text-left rounded-xl border px-5 py-4 transition-all ${
                form.plan === p.id
                  ? "border-primary bg-primary/10"
                  : "border-border hover:border-primary/40"
              }`}
            >
              <span>
                <span className={`block font-semibold ${form.plan === p.id ? "text-primary" : "text-foreground"}`}>{p.label}</span>
                <span className="block text-xs text-muted-foreground mt-0.5">{p.description}</span>
              </span>
              <span className="font-heading font-bold text-xl text-primary shrink-0">GH₵{p.amount}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="payerName" className={labelClass}>Your name</label>
          <input id="payerName" className={inputClass} value={form.payerName} onChange={(e) => update("payerName", e.target.value)} autoComplete="name" />
        </div>
        <div>
          <label htmlFor="phone" className={labelClass}>Phone / WhatsApp</label>
          <input id="phone" className={inputClass} value={form.phone} onChange={(e) => update("phone", e.target.value)} autoComplete="tel" inputMode="tel" placeholder="024 000 0000" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="email" className={labelClass}>Email (for your receipt)</label>
          <input id="email" type="email" className={inputClass} value={form.email} onChange={(e) => update("email", e.target.value)} autoComplete="email" />
        </div>
        <div>
          <label htmlFor="studentName" className={labelClass}>Student&apos;s name (if different)</label>
          <input id="studentName" className={inputClass} value={form.studentName} onChange={(e) => update("studentName", e.target.value)} />
        </div>
        <div>
          <label htmlFor="instrument" className={labelClass}>Instrument</label>
          <select id="instrument" className={inputClass} value={form.instrument} onChange={(e) => update("instrument", e.target.value)}>
            <option value="">Choose (optional)</option>
            {PAYMENT_INSTRUMENTS.map((i) => (
              <option key={i} value={i}>{i}</option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="border-t border-border pt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <p className="flex items-start gap-2 text-xs text-muted-foreground max-w-xs">
          <Lock className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          You&apos;ll finish on Paystack&apos;s secure page with MoMo or card. We never see your PIN or card details.
        </p>
        <button
          type="submit"
          disabled={sending}
          className="inline-flex items-center justify-center gap-2 bg-primary text-primary-foreground font-bold px-7 py-3 rounded-full teal-glow hover:opacity-90 transition-all text-sm disabled:opacity-60 disabled:pointer-events-none"
        >
          {sending ? (
            <>Opening checkout… <Loader2 className="w-4 h-4 animate-spin" /></>
          ) : (
            <>Pay {plan ? `GH₵${plan.amount}` : ""} <CreditCard className="w-4 h-4" /></>
          )}
        </button>
      </div>
    </form>
  );
}
