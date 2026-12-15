import type { Metadata } from "next";
import { Suspense } from "react";
import BookingForm from "./BookingForm";
import { getInstructors } from "@/lib/instructors-server";

export const metadata: Metadata = {
  title: "Book a Trial Lesson | Gnosis Fundamental Music Academy",
  description:
    "Choose an instrument, an instructor and a time that suits you. The school will call or WhatsApp you to confirm your trial lesson.",
};

export default async function BookPage() {
  const instructors = await getInstructors();
  return (
    <div className="min-h-screen bg-background pt-24 pb-16 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-10">
          <span className="inline-block bg-primary/10 border border-primary/30 text-primary text-xs font-semibold uppercase tracking-widest px-4 py-2 rounded-full mb-4">
            Trial Lesson · GH₵50
          </span>
          <h1 className="font-heading font-black text-4xl sm:text-5xl text-foreground mb-3 text-balance">
            Book a Trial Lesson
          </h1>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Pick an instrument, an instructor and a time that suits you. We&apos;ll call or WhatsApp you to confirm
            the slot. Nothing is booked until we confirm.
          </p>
        </div>
        {/* The form reads ?instructor= and ?instrument= from the URL, which
            needs a Suspense boundary so the rest of the page stays static. */}
        <Suspense fallback={<div className="h-[600px] bg-surface border border-border rounded-2xl" />}>
          <BookingForm instructors={instructors} />
        </Suspense>
      </div>
    </div>
  );
}
