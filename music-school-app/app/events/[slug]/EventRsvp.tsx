"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { AlertCircle, CalendarCheck, CheckCircle2, History, Loader2 } from "lucide-react";
import { canRsvp, eventDateText, isPast, type SchoolEvent } from "@/lib/events";
import { useToday } from "@/lib/hooks/use-today";
import { submitNetlifyForm, SCHOOL_EMAIL, SCHOOL_PHONE_DISPLAY } from "@/lib/submitForm";

const inputClass =
  "w-full bg-background border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/30 transition-colors";
const labelClass = "block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5";

export default function EventRsvp({ event }: { event: SchoolEvent }) {
  const today = useToday();
  const [form, setForm] = useState({ name: "", phone: "", email: "", guests: "1", notes: "" });
  const [botField, setBotField] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const interestOnly = Boolean(event.ongoing);

  if (isPast(event, today)) {
    return (
      <Card>
        <History className="w-8 h-8 text-muted-foreground mb-3" />
        <h2 className="font-heading font-bold text-xl text-foreground mb-2">This event has passed</h2>
        <p className="text-sm text-muted-foreground mb-5">
          Thank you to everyone who came. See what&apos;s coming up next.
        </p>
        <Link
          href="/events"
          className="inline-flex items-center gap-2 bg-primary text-primary-foreground font-semibold px-6 py-2.5 rounded-full teal-glow hover:opacity-90 transition-all"
        >
          Upcoming events
        </Link>
      </Card>
    );
  }

  if (!canRsvp(event, today)) {
    return (
      <Card>
        <h2 className="font-heading font-bold text-xl text-foreground mb-2">No RSVP needed</h2>
        <p className="text-sm text-muted-foreground">
          Questions? Call {SCHOOL_PHONE_DISPLAY} or email {SCHOOL_EMAIL}.
        </p>
      </Card>
    );
  }

  if (done) {
    return (
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
        <Card className="text-center">
          <div className="w-16 h-16 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center mx-auto mb-4 teal-glow">
            <CheckCircle2 className="w-8 h-8 text-primary" />
          </div>
          <h2 className="font-heading font-bold text-2xl text-foreground mb-3">
            {interestOnly ? "You're on the list" : "See you there"}
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Thanks, <strong className="text-foreground">{form.name.split(" ")[0]}</strong>.{" "}
            {interestOnly ? (
              <>We&apos;ll call or WhatsApp you on <strong className="text-primary">{form.phone}</strong> when the next {event.title.toLowerCase()} is scheduled.</>
            ) : (
              <>
                We&apos;ve noted {form.guests === "1" ? "your seat" : `${form.guests} seats`} for{" "}
                <strong className="text-foreground">{event.title}</strong> ({eventDateText(event)}). If anything
                changes we&apos;ll contact you on <strong className="text-primary">{form.phone}</strong>.
              </>
            )}
          </p>
        </Card>
      </motion.div>
    );
  }

  function update<K extends keyof typeof form>(field: K, value: string) {
    setForm((p) => ({ ...p, [field]: value }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    let problem: string | null = null;
    if (!form.name.trim()) problem = "Please enter your name.";
    else if (form.phone.replace(/\D/g, "").length < 9) problem = "Please enter a phone or WhatsApp number we can reach you on.";
    else if (form.email.trim() && !/^\S+@\S+\.\S+$/.test(form.email.trim())) problem = "Please check your email address.";
    setError(problem);
    if (problem) return;

    setSending(true);
    try {
      await submitNetlifyForm("event-rsvp", {
        event: event.title,
        eventDate: event.ongoing ?? `${eventDateText(event)}${event.date ? ` (${event.date})` : ""}`,
        rsvpType: interestOnly ? "Notify me of next date" : "Attending",
        name: form.name,
        phone: form.phone,
        email: form.email,
        guests: interestOnly ? "" : form.guests,
        notes: form.notes,
        "bot-field": botField,
      });
      setDone(true);
    } catch {
      setError(
        `Sorry, we couldn't send your RSVP. Please try again, or call ${SCHOOL_PHONE_DISPLAY} / email ${SCHOOL_EMAIL}.`,
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <Card>
      <div className="flex items-center gap-3 mb-1">
        <CalendarCheck className="w-6 h-6 text-primary" />
        <h2 className="font-heading font-bold text-2xl text-foreground">{interestOnly ? "Get notified" : "RSVP"}</h2>
      </div>
      <p className="text-sm text-muted-foreground mb-6">
        {interestOnly
          ? "Leave your number and we'll tell you when the next date is set."
          : "Let us know you're coming so we can save you a seat."}
      </p>
      <form onSubmit={submit} noValidate className="space-y-4">
        <p className="hidden" aria-hidden="true">
          <label>
            Don&apos;t fill this out:{" "}
            <input name="bot-field" tabIndex={-1} autoComplete="off" value={botField} onChange={(e) => setBotField(e.target.value)} />
          </label>
        </p>
        <div>
          <label htmlFor="rsvp-name" className={labelClass}>Your name *</label>
          <input id="rsvp-name" autoComplete="name" value={form.name} onChange={(e) => update("name", e.target.value)} placeholder="Ama Mensah" className={inputClass} />
        </div>
        <div>
          <label htmlFor="rsvp-phone" className={labelClass}>Phone / WhatsApp *</label>
          <input id="rsvp-phone" type="tel" autoComplete="tel" value={form.phone} onChange={(e) => update("phone", e.target.value)} placeholder="026 000 0000" className={inputClass} />
        </div>
        <div>
          <label htmlFor="rsvp-email" className={labelClass}>Email (optional)</label>
          <input id="rsvp-email" type="email" autoComplete="email" value={form.email} onChange={(e) => update("email", e.target.value)} placeholder="ama@example.com" className={inputClass} />
        </div>
        {!interestOnly && (
          <div>
            <label htmlFor="rsvp-guests" className={labelClass}>How many people (including you)?</label>
            <select id="rsvp-guests" value={form.guests} onChange={(e) => update("guests", e.target.value)} className={inputClass}>
              {["1", "2", "3", "4", "5", "6+"].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>
        )}
        <div>
          <label htmlFor="rsvp-notes" className={labelClass}>Note (optional)</label>
          <textarea
            id="rsvp-notes"
            rows={2}
            value={form.notes}
            onChange={(e) => update("notes", e.target.value)}
            placeholder={interestOnly ? "Instrument or topic you're interested in" : "e.g. parent of a performing student"}
            className={`${inputClass} resize-none`}
          />
        </div>
        {error && (
          <p role="alert" className="flex items-start gap-2 text-sm text-destructive">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" /> {error}
          </p>
        )}
        <button
          type="submit"
          disabled={sending}
          className="w-full inline-flex items-center justify-center gap-2 bg-primary text-primary-foreground font-bold px-6 py-3 rounded-full teal-glow hover:opacity-90 transition-all disabled:opacity-60"
        >
          {sending ? <><Loader2 className="w-4 h-4 animate-spin" /> Sending…</> : interestOnly ? "Notify me" : "Send RSVP"}
        </button>
      </form>
    </Card>
  );
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`bg-surface border border-border rounded-2xl p-6 sm:p-8 ${className}`}>{children}</div>;
}
