import type { Metadata } from "next";
import Link from "next/link";
import LegalPage, { type LegalSection } from "@/components/LegalPage";
import { site } from "@/lib/site";

// TEMPLATE: written as a starting point for the school, not legal advice.
// The fee, missed-lesson and refund rules below are sensible defaults; check
// they match how the school actually works, have the page reviewed, and
// update UPDATED when it changes.
const UPDATED = "14 December 2026";

export const metadata: Metadata = {
  title: "Terms of Service | Gnosis Fundamental Music Academy",
  description:
    "The terms for using the Gnosis Fundamental Music Academy website, booking trial lessons, enrolling and paying fees.",
};

const sections: LegalSection[] = [
  {
    id: "about",
    title: "About these terms",
    body: (
      <p>
        These terms apply when you use this website, book a trial lesson, enrol, RSVP to an event or pay fees to{" "}
        {site.name} (&quot;Gnosis&quot;, &quot;we&quot;, &quot;us&quot;), {site.address}. By using the website or our
        services you agree to them. If a student is under 18, the parent or guardian who books or enrols them agrees on
        their behalf.
      </p>
    ),
  },
  {
    id: "bookings",
    title: "Trial lessons and bookings",
    body: (
      <ul>
        <li>
          Sending the booking form is a request, not a confirmed slot. A lesson is booked only once we call or WhatsApp
          you to confirm the time and instructor.
        </li>
        <li>
          The trial or intro lesson costs GH₵50 unless we tell you otherwise. You can pay at the studio or, where
          available, online.
        </li>
        <li>
          If you cannot make a confirmed trial lesson, please let us know at least 24 hours before so we can offer the
          slot to someone else and rebook you.
        </li>
      </ul>
    ),
  },
  {
    id: "enrolment",
    title: "Enrolment",
    body: (
      <ul>
        <li>
          Students are admitted from age six. We place each student in a class for their age group and level, and may
          suggest a different class or instrument if we think it will suit them better.
        </li>
        <li>
          Please give us accurate details, and tell us about anything that could affect a student&apos;s lessons, such
          as a health condition or learning need.
        </li>
        <li>
          We may change a student&apos;s instructor, class time or room when we need to, and will tell you in advance
          where we can.
        </li>
      </ul>
    ),
  },
  {
    id: "fees",
    title: "Fees and payment",
    body: (
      <ul>
        <li>
          Current fees are shown on our <Link href="/pricing">Pricing page</Link>. Monthly fees are due at the start of
          each month, before lessons for that month begin.
        </li>
        <li>
          You can pay at the studio, by Mobile Money, or online through Paystack where that option is available. Online
          payments are processed by Paystack, and their terms also apply to the payment itself.
        </li>
        <li>
          We may change our fees. We will give at least one month&apos;s notice, and a change never affects a month you
          have already paid for.
        </li>
      </ul>
    ),
  },
  {
    id: "missed-lessons",
    title: "Missed lessons, cancellations and refunds",
    body: (
      <ul>
        <li>
          If a student misses a lesson, we will try to arrange a make-up session where an instructor is available, but
          we cannot guarantee one, and a missed lesson does not reduce the monthly fee.
        </li>
        <li>
          If we cancel a lesson, we will offer a make-up session or carry the lesson over to the next month.
        </li>
        <li>
          To stop lessons, please tell us before the next month begins. Fees for a month that has started are not
          normally refunded, but we will look kindly at special circumstances such as illness or relocation.
        </li>
        <li>
          If you are charged twice or by mistake, contact us and we will refund the extra amount.
        </li>
      </ul>
    ),
  },
  {
    id: "conduct",
    title: "Conduct and safety",
    body: (
      <ul>
        <li>
          We expect students, parents and visitors to treat instructors, other students and the studio with respect. We
          may suspend or end lessons for behaviour that puts others at risk or seriously disrupts classes.
        </li>
        <li>
          Parents and guardians are responsible for children before and after their lesson times. Please drop off and
          collect children on time.
        </li>
        <li>
          Please take care of school instruments and equipment. We may ask you to pay for damage caused deliberately or
          through carelessness.
        </li>
      </ul>
    ),
  },
  {
    id: "events",
    title: "Events, photos and recordings",
    body: (
      <>
        <p>
          RSVPing to an event helps us plan seating; it does not guarantee a seat if an event is full. Event dates can
          change, and we will update the <Link href="/events">Events page</Link> and contact people who RSVPed.
        </p>
        <p>
          We sometimes take photos or videos at lessons, recitals and events to share on our website and social media.
          If you would rather a student not appear, tell us and we will respect that.
        </p>
      </>
    ),
  },
  {
    id: "website",
    title: "Using this website",
    body: (
      <ul>
        <li>
          The text, photos, videos, roadmaps and logo on this site belong to Gnosis or are used with permission. You may
          view and share pages for personal use, but please do not copy them for commercial use without asking us.
        </li>
        <li>
          We work to keep the information here accurate, but schedules, fees and events can change. If anything differs
          from what we tell you directly, what we tell you directly applies.
        </li>
        <li>Please do not misuse the forms, for example by sending spam or someone else&apos;s details.</li>
      </ul>
    ),
  },
  {
    id: "liability",
    title: "Our responsibility to you",
    body: (
      <p>
        We teach with care, but we cannot promise particular exam results or progress, which depend on practice and many
        other factors. We are not responsible for loss or damage to personal belongings left at the studio. Nothing in
        these terms limits any rights you have under Ghanaian law that cannot be limited.
      </p>
    ),
  },
  {
    id: "privacy",
    title: "Your personal information",
    body: (
      <p>
        How we handle the details you give us is explained in our <Link href="/privacy">Privacy Policy</Link>.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes and contact",
    body: (
      <p>
        We may update these terms from time to time; the date at the top shows the latest version. These terms are
        governed by the laws of Ghana. Questions? Email <a href={`mailto:${site.email}`}>{site.email}</a> or call{" "}
        <a href={`tel:${site.phones[0].tel}`}>{site.phones[0].display}</a>.
      </p>
    ),
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      updated={UPDATED}
      intro={
        <p>
          The practical rules for lessons, bookings, fees and using this website, written in plain language.
        </p>
      }
      sections={sections}
    />
  );
}
