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
    // The form reads ?instructor= and ?instrument= from the URL, which needs a
    // Suspense boundary so the page itself stays static.
    <Suspense fallback={<div className="stage min-h-svh" />}>
      <BookingForm instructors={instructors} />
    </Suspense>
  );
}
