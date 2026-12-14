"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, Clock, Loader2 } from "lucide-react";
import { SCHOOL_PHONE_DISPLAY } from "@/lib/submitForm";

type Result = {
  paid: boolean;
  status: string;
  reference: string;
  amount: number;
  channel: string;
  plan: string | null;
  payerName: string | null;
  message: string;
};

type State = { kind: "loading" } | { kind: "error"; message: string } | { kind: "done"; result: Result };

const CHANNEL: Record<string, string> = { mobile_money: "Mobile Money", card: "card" };

export default function PaymentResult() {
  const params = useSearchParams();
  const reference = params.get("reference") ?? params.get("trxref") ?? "";
  const [state, setState] = useState<State>(() =>
    reference ? { kind: "loading" } : { kind: "error", message: "No payment reference was found in the link." },
  );

  useEffect(() => {
    if (!reference) return;
    let cancelled = false;
    // MoMo approvals can lag a few seconds, so re-check a pending payment a few times.
    async function check(attempt: number) {
      try {
        const res = await fetch(`/api/payments/verify?reference=${encodeURIComponent(reference)}`, { cache: "no-store" });
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) throw new Error(data.error || "We couldn't check this payment.");
        if (!data.paid && (data.status === "ongoing" || data.status === "pending") && attempt < 5) {
          setTimeout(() => check(attempt + 1), 3000);
          return;
        }
        setState({ kind: "done", result: data });
      } catch (err) {
        if (!cancelled) setState({ kind: "error", message: err instanceof Error ? err.message : "Something went wrong." });
      }
    }
    check(0);
    return () => {
      cancelled = true;
    };
  }, [reference]);

  const card = "bg-surface border border-border rounded-2xl p-8 sm:p-10 text-center";

  if (state.kind === "loading") {
    return (
      <div className={card}>
        <Loader2 className="w-10 h-10 text-primary animate-spin mx-auto mb-5" />
        <h1 className="font-heading font-bold text-2xl text-foreground mb-2">Checking your payment…</h1>
        <p className="text-muted-foreground text-sm">This takes a few seconds. Please don&apos;t close this page.</p>
      </div>
    );
  }

  if (state.kind === "done" && state.result.paid) {
    const r = state.result;
    return (
      <div className={card}>
        <div className="w-20 h-20 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center mx-auto mb-6 teal-glow">
          <CheckCircle2 className="w-10 h-10 text-primary" />
        </div>
        <h1 className="font-heading font-black text-3xl sm:text-4xl text-foreground mb-4">Payment received</h1>
        <p className="text-muted-foreground mb-6 leading-relaxed">
          Thank you{r.payerName ? <>, <strong className="text-foreground">{r.payerName.split(" ")[0]}</strong></> : null}. We
          received <strong className="text-primary">GH₵{r.amount}</strong>
          {r.plan ? <> for <strong className="text-foreground">{r.plan.toLowerCase()}</strong></> : null}
          {CHANNEL[r.channel] ? <> by {CHANNEL[r.channel]}</> : null}. Paystack has emailed you a receipt.
        </p>
        <p className="text-xs text-muted-foreground mb-8">
          Reference: <span className="font-mono text-foreground">{r.reference}</span>. Keep it in case you need to contact us.
        </p>
        <Link href="/" className="inline-flex items-center gap-2 bg-primary text-primary-foreground font-bold px-8 py-3 rounded-full teal-glow hover:opacity-90 transition-all">
          Back to Homepage
        </Link>
      </div>
    );
  }

  const pending = state.kind === "done" && (state.result.status === "ongoing" || state.result.status === "pending");
  const message =
    state.kind === "error"
      ? state.message
      : pending
        ? "Your payment is still being processed. If you approved it on your phone, it should go through shortly and Paystack will email your receipt."
        : `The payment didn't go through${state.result.message ? ` (${state.result.message})` : ""}. You have not been charged.`;

  return (
    <div className={card}>
      <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-5">
        {pending ? <Clock className="w-8 h-8 text-primary" /> : <AlertCircle className="w-8 h-8 text-destructive" />}
      </div>
      <h1 className="font-heading font-bold text-2xl text-foreground mb-3">{pending ? "Payment pending" : "Payment not completed"}</h1>
      <p className="text-muted-foreground mb-6 leading-relaxed">{message}</p>
      {reference && (
        <p className="text-xs text-muted-foreground mb-6">
          Reference: <span className="font-mono text-foreground">{reference}</span>
        </p>
      )}
      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <Link href="/pay" className="inline-flex justify-center bg-primary text-primary-foreground font-bold px-7 py-3 rounded-full hover:opacity-90 transition-all text-sm">
          Try again
        </Link>
        <a href={`tel:${SCHOOL_PHONE_DISPLAY.replace(/\s/g, "")}`} className="inline-flex justify-center border border-primary/50 text-primary font-bold px-7 py-3 rounded-full hover:bg-primary/10 transition-all text-sm">
          Call {SCHOOL_PHONE_DISPLAY}
        </a>
      </div>
    </div>
  );
}
