import type { Metadata } from "next";
import { Suspense } from "react";
import PaymentResult from "./PaymentResult";

export const metadata: Metadata = {
  title: "Payment Status | Gnosis Fundamental Music Academy",
  robots: { index: false },
};

export default function PaymentCallbackPage() {
  return (
    <div className="min-h-screen bg-background pt-24 pb-16 px-4">
      <div className="max-w-xl mx-auto">
        {/* Reads ?reference= from the URL Paystack sends the payer back to. */}
        <Suspense fallback={<div className="h-80 bg-surface border border-border rounded-2xl" />}>
          <PaymentResult />
        </Suspense>
      </div>
    </div>
  );
}
