import type { Metadata } from "next";
import Link from "next/link";
import LegalPage, { type LegalSection } from "@/components/LegalPage";
import { site } from "@/lib/site";

// TEMPLATE: written as a starting point for the school, not legal advice.
// Have it reviewed (ideally by someone familiar with Ghana's Data Protection
// Act, 2012 (Act 843)) before relying on it, and update UPDATED when it changes.
const UPDATED = "27 December 2026";

export const metadata: Metadata = {
  title: "Privacy Policy | Gnosis Fundamental Music Academy",
  description:
    "How Gnosis Fundamental Music Academy collects, uses and protects the personal information you share through our website, forms and payments.",
};

const contactLine = (
  <>
    email <a href={`mailto:${site.email}`}>{site.email}</a> or call{" "}
    {site.phones.map((p, i) => (
      <span key={p.tel}>
        {i > 0 && " or "}
        <a href={`tel:${p.tel}`}>{p.display}</a>
      </span>
    ))}
  </>
);

const sections: LegalSection[] = [
  {
    id: "who-we-are",
    title: "Who we are",
    body: (
      <p>
        {site.name} (&quot;Gnosis&quot;, &quot;we&quot;, &quot;us&quot;) is a music school at {site.address}. We are
        responsible for the personal information described in this policy. To reach us about anything here,{" "}
        {contactLine}.
      </p>
    ),
  },
  {
    id: "what-we-collect",
    title: "What we collect",
    body: (
      <>
        <p>We only collect what you choose to give us through the forms on this website:</p>
        <ul>
          <li>
            <strong>Registration:</strong> first and last name, email, phone number, age, instrument, experience level,
            goals and any notes you add.
          </li>
          <li>
            <strong>Trial lesson booking:</strong> your name, the student&apos;s name (if different), phone, email, age,
            instrument, preferred instructor, preferred dates and times, experience level and notes.
          </li>
          <li>
            <strong>Contact form:</strong> name, email, phone and your message.
          </li>
          <li>
            <strong>Event RSVP:</strong> name, phone, email, the event, number of guests and notes.
          </li>
          <li>
            <strong>Online payments</strong> (when offered): your name, email, phone, what you are paying for, the amount
            and the payment reference. Card and Mobile Money details are entered on Paystack&apos;s secure page and are
            never seen or stored by us.
          </li>
        </ul>
        <p>
          We do not use advertising or tracking cookies, and we do not run analytics that follow you across sites. The
          website stores one small setting in your browser (your light or dark theme choice) so it looks the same next
          time; it is not sent to us.
        </p>
      </>
    ),
  },
  {
    id: "how-we-use-it",
    title: "How we use it",
    body: (
      <>
        <p>We use your information to:</p>
        <ul>
          <li>respond to your enquiry and call or WhatsApp you about lessons, bookings and events;</li>
          <li>enrol students, plan classes and match them with a suitable instructor;</li>
          <li>confirm and record payments and send receipts;</li>
          <li>keep basic records the school needs to run, and meet our legal obligations.</li>
        </ul>
        <p>
          We will only send you news about recitals, workshops or new programmes if you have asked to hear from us or
          are already a student or parent, and you can ask us to stop at any time. We never sell your information.
        </p>
      </>
    ),
  },
  {
    id: "legal-basis",
    title: "Why we are allowed to use it",
    body: (
      <p>
        We process personal information in line with Ghana&apos;s Data Protection Act, 2012 (Act 843). We rely on your
        consent when you submit a form, on the need to take steps you have asked for (such as booking a lesson or
        enrolling), on our legitimate interest in running the school, and on any legal duty we have, for example to
        keep financial records.
      </p>
    ),
  },
  {
    id: "children",
    title: "Children",
    body: (
      <p>
        Many of our students are under 18. If a student is a child, a parent or guardian should fill in the form or
        give their permission before it is sent, and we will treat the parent or guardian as our main contact. If you
        believe a child has sent us information without that permission, please contact us and we will delete it.
      </p>
    ),
  },
  {
    id: "who-we-share-with",
    title: "Who we share it with",
    body: (
      <>
        <p>We share information only with people and services that help us run the school:</p>
        <ul>
          <li>
            <strong>Our instructors</strong>, who see the details they need to teach a student or run a trial lesson.
          </li>
          <li>
            <strong>Vercel</strong>, which hosts this website.
          </li>
          <li>
            <strong>Supabase</strong>, which stores form submissions and student portal accounts on our behalf.
          </li>
          <li>
            <strong>Brevo</strong>, which sends our emails: a copy of each form you submit to the school&apos;s own
            inbox, and sign-in emails for the student portal.
          </li>
          <li>
            <strong>Paystack</strong>, which processes online payments. Paystack&apos;s own privacy policy applies to the
            details you enter on its payment page.
          </li>
          <li>Authorities, if the law requires us to.</li>
        </ul>
        <p>
          Some of these providers store data on servers outside Ghana. Where that happens, we use providers that
          protect personal information to a standard comparable to Ghanaian law.
        </p>
      </>
    ),
  },
  {
    id: "how-long",
    title: "How long we keep it",
    body: (
      <p>
        We keep enquiry, booking and RSVP details for up to 12 months if you do not go on to enrol. We keep student
        records while the student is with us and for up to 2 years afterwards, and payment records for as long as tax
        and accounting rules require (usually 6 years). After that we delete them or make them anonymous.
      </p>
    ),
  },
  {
    id: "security",
    title: "Keeping it safe",
    body: (
      <p>
        This website is served over an encrypted (HTTPS) connection, form submissions are stored in a private database
        and emailed to the school, where only authorised school staff can see them, and payments are handled entirely
        by Paystack. No system is perfectly secure, but if we ever learn of a breach that puts your information at
        risk we will tell you and the Data
        Protection Commission as the law requires.
      </p>
    ),
  },
  {
    id: "your-rights",
    title: "Your rights",
    body: (
      <>
        <p>Under the Data Protection Act you can ask us to:</p>
        <ul>
          <li>tell you what information we hold about you and give you a copy;</li>
          <li>correct anything that is wrong or out of date;</li>
          <li>delete your information, where we no longer need to keep it;</li>
          <li>stop using it for news and marketing, or stop using it for another purpose you object to.</li>
        </ul>
        <p>
          To do any of these, {contactLine}. We will reply within 21 days. If you are unhappy with how we handled your
          request, you can complain to the{" "}
          <a href="https://www.dataprotection.org.gh" target="_blank" rel="noopener noreferrer">
            Data Protection Commission of Ghana
          </a>
          .
        </p>
      </>
    ),
  },
  {
    id: "changes",
    title: "Changes to this policy",
    body: (
      <p>
        We may update this policy as the school and website change, for example when new features are added. The date
        at the top shows when it was last changed. See also our <Link href="/terms">Terms of Service</Link>.
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated={UPDATED}
      intro={
        <p>
          This policy explains what personal information we collect when you use our website, why we collect it, and
          the choices you have. We keep it short and plain on purpose.
        </p>
      }
      sections={sections}
    />
  );
}
