/**
 * What students can pay for online. This file is shared by the browser and
 * the server, so it must never contain keys.
 *
 * The server always takes the amount from here, never from the browser, so a
 * visitor can't change what they're charged. To change a fee, edit the
 * amount here and on the Pricing page (app/pricing/page.tsx).
 */
export const PAYMENT_PLANS = [
  {
    id: "intro",
    label: "Intro / trial lesson",
    shortLabel: "Intro lesson",
    amount: 50,
    description: "One trial lesson with an instructor of your choice.",
  },
  {
    id: "monthly-1x",
    label: "Monthly fee: once a week",
    shortLabel: "Once a week",
    amount: 450,
    description: "One 2-hour session per week, for one month.",
  },
  {
    id: "monthly-2x",
    label: "Monthly fee: twice a week",
    shortLabel: "Twice a week",
    amount: 700,
    description: "Two 2-hour sessions per week, for one month.",
  },
] as const;

export type PaymentPlan = (typeof PAYMENT_PLANS)[number];
export type PaymentPlanId = PaymentPlan["id"];

export function getPaymentPlan(id: string | null | undefined): PaymentPlan | undefined {
  return PAYMENT_PLANS.find((p) => p.id === id);
}

/** Same instrument names as trial booking, so a booking can pre-fill payment. */
export { BOOKABLE_INSTRUMENTS as PAYMENT_INSTRUMENTS } from "./instructors";
