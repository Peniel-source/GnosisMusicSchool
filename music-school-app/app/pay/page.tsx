import type { Metadata } from "next";
import { PAYMENT_INSTRUMENTS, getPaymentPlan } from "@/lib/payments";
import { isPaystackEnabled, isPaystackTestMode } from "@/lib/paystack";
import PayForm from "./PayForm";

export const metadata: Metadata = {
  title: "Pay Fees Online | Gnosis Fundamental Music Academy",
  description:
    "Pay your monthly fees or GH₵50 intro lesson with MTN MoMo, Telecel Cash, AirtelTigo Money or card, securely through Paystack.",
};

// Read the Paystack key on each request, so adding it in Netlify switches
// payments on without changing code.
export const dynamic = "force-dynamic";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default async function PayPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const one = (k: string) => (typeof params[k] === "string" ? (params[k] as string).slice(0, 120) : "");

  return (
    <div className="min-h-screen bg-background pt-24 pb-16 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-10">
          <span className="inline-block bg-primary/10 border border-primary/30 text-primary text-xs font-semibold uppercase tracking-widest px-4 py-2 rounded-full mb-4">
            Mobile Money · Card
          </span>
          <h1 className="font-heading font-black text-4xl sm:text-5xl text-foreground mb-3 text-balance">Pay Fees Online</h1>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Pay your monthly fees or intro lesson with MTN MoMo, Telecel Cash, AirtelTigo Money or a bank card. Payments
            are handled securely by Paystack, and you&apos;ll get a receipt by email.
          </p>
        </div>
        <PayForm
          enabled={isPaystackEnabled()}
          testMode={isPaystackTestMode()}
          initial={{
            plan: getPaymentPlan(one("plan"))?.id ?? "",
            payerName: one("name"),
            email: one("email"),
            phone: one("phone"),
            studentName: one("student"),
            instrument: (PAYMENT_INSTRUMENTS as readonly string[]).includes(one("instrument")) ? one("instrument") : "",
          }}
        />
      </div>
    </div>
  );
}
