"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { AlertCircle, CalendarCheck, CheckCircle2, Loader2, Sparkles } from "lucide-react";
import { submitNetlifyForm, SCHOOL_EMAIL, SCHOOL_PHONE_DISPLAY } from "@/lib/submitForm";
import {
  BOOKABLE_INSTRUMENTS,
  TIME_WINDOWS,
  findInstructor,
  instructorsFor,
  isBookableInstrument,
  type BookableInstrument,
  type Instructor,
} from "@/lib/instructors";

const NO_PREFERENCE = "no-preference";

const inputClass =
  "w-full bg-background border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/30 transition-colors";
const labelClass = "block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5";

function toDateInput(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function formatDate(value: string) {
  if (!value) return "";
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/** Studio hours (see Footer): Mon–Fri 9am–8pm, Sat–Sun 10am–6pm. */
function isWeekend(value: string) {
  if (!value) return false;
  const [y, m, d] = value.split("-").map(Number);
  const day = new Date(y, m - 1, d).getDay();
  return day === 0 || day === 6;
}
const WEEKEND_CLOSED = "Evening (6pm – 8pm)";

export default function BookingForm({ instructors }: { instructors: Instructor[] }) {
  const getInstructor = (slug: string) => findInstructor(instructors, slug);
  const params = useSearchParams();

  // Pre-fill from links like /book?instructor=kojo-branham or /book?instrument=Piano.
  const [initial] = useState(() => {
    const fromLink = getInstructor(params.get("instructor") ?? "");
    const instrumentParam = params.get("instrument");
    // Coming from an instructor's "Book with ..." button: pick the instrument
    // they teach (their main one if they teach several) so the instructor
    // shows as selected straight away. ?instrument= wins if they teach it.
    const instrument: BookableInstrument | "" =
      isBookableInstrument(instrumentParam) && (!fromLink || fromLink.teaches.includes(instrumentParam))
        ? instrumentParam
        : fromLink?.teaches[0] ?? (isBookableInstrument(instrumentParam) ? instrumentParam : "");
    return { instrument, instructor: fromLink?.slug ?? "" };
  });
  const [minDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return toDateInput(d);
  });

  const [form, setForm] = useState({
    instrument: initial.instrument as BookableInstrument | "",
    instructor: initial.instructor,
    preferredDate: "",
    preferredTime: "",
    alternativeTime: "",
    name: "",
    studentName: "",
    phone: "",
    email: "",
    age: "",
    experience: "",
    notes: "",
  });
  const [botField, setBotField] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function update<K extends keyof typeof form>(field: K, value: (typeof form)[K]) {
    setForm((p) => ({ ...p, [field]: value }));
  }

  function chooseInstrument(inst: BookableInstrument) {
    setForm((p) => {
      const keep = p.instructor && getInstructor(p.instructor)?.teaches.includes(inst);
      return { ...p, instrument: inst, instructor: keep ? p.instructor : "" };
    });
  }

  const weekend = isWeekend(form.preferredDate);
  // Weekend mornings start at 10am, so say so in the summary and the submission.
  const timeLabel = weekend ? form.preferredTime.replace("9am", "10am") : form.preferredTime;
  const available = form.instrument ? instructorsFor(instructors, form.instrument) : [];
  const chosen = getInstructor(form.instructor);
  const instructorLabel = chosen ? chosen.name : form.instructor === NO_PREFERENCE ? "No preference" : "";

  function validate(): string | null {
    if (!form.instrument) return "Please choose an instrument.";
    if (!form.instructor) return "Please choose an instructor, or pick “No preference”.";
    if (!form.preferredDate) return "Please choose a preferred day.";
    if (form.preferredDate < minDate) return "Please choose a day from tomorrow onwards.";
    if (!form.preferredTime) return "Please choose a preferred time of day.";
    if (isWeekend(form.preferredDate) && form.preferredTime === WEEKEND_CLOSED)
      return "Weekend lessons end at 6pm. Please pick an earlier time.";
    if (!form.name.trim()) return "Please enter your name.";
    if (form.phone.replace(/\D/g, "").length < 9) return "Please enter a phone or WhatsApp number we can reach you on.";
    if (form.email.trim() && !/^\S+@\S+\.\S+$/.test(form.email.trim())) return "Please check your email address.";
    return null;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const problem = validate();
    setError(problem);
    if (problem) return;

    setSending(true);
    try {
      await submitNetlifyForm("trial-booking", {
        instrument: form.instrument,
        instructor: instructorLabel,
        preferredDate: `${formatDate(form.preferredDate)} (${form.preferredDate})`,
        preferredTime: timeLabel,
        alternativeTime: form.alternativeTime,
        name: form.name,
        studentName: form.studentName,
        phone: form.phone,
        email: form.email,
        age: form.age,
        experience: form.experience,
        notes: form.notes,
        "bot-field": botField,
      });
      setDone(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setError(
        `Sorry, we couldn't send your request. Please try again, or call ${SCHOOL_PHONE_DISPLAY} / email ${SCHOOL_EMAIL}.`,
      );
    } finally {
      setSending(false);
    }
  }

  if (done) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-surface border border-border rounded-2xl p-8 sm:p-10 text-center"
      >
        <div className="w-20 h-20 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center mx-auto mb-6 teal-glow">
          <CheckCircle2 className="w-10 h-10 text-primary" />
        </div>
        <h2 className="font-heading font-black text-3xl sm:text-4xl text-foreground mb-4">Request received</h2>
        <p className="text-muted-foreground mb-6 leading-relaxed max-w-lg mx-auto">
          Thanks, <strong className="text-foreground">{form.name.split(" ")[0]}</strong>. You asked for a{" "}
          <strong className="text-foreground">{form.instrument.toLowerCase()}</strong> trial
          {chosen ? <> with <strong className="text-foreground">{chosen.shortName}</strong></> : null} on{" "}
          <strong className="text-foreground">{formatDate(form.preferredDate)}</strong>,{" "}
          {timeLabel.toLowerCase()}. We&apos;ll call or WhatsApp you on{" "}
          <strong className="text-primary">{form.phone}</strong> within 24 hours to confirm the exact time.
        </p>
        <p className="text-xs text-muted-foreground mb-8">
          Your slot isn&apos;t booked until we confirm. Need it sooner? Call {SCHOOL_PHONE_DISPLAY}.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 bg-primary text-primary-foreground font-bold px-8 py-3 rounded-full teal-glow hover:opacity-90 transition-all"
        >
          Back to Homepage
        </Link>
      </motion.div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="bg-surface border border-border rounded-2xl p-6 sm:p-8 space-y-10">
      {/* Honeypot for spam bots. Real visitors never see or fill this. */}
      <p className="hidden" aria-hidden="true">
        <label>
          Don&apos;t fill this out:{" "}
          <input name="bot-field" tabIndex={-1} autoComplete="off" value={botField} onChange={(e) => setBotField(e.target.value)} />
        </label>
      </p>

      {/* Arrived from an instructor's profile: show who they're booking with. */}
      {chosen && chosen.slug === initial.instructor && (
        <div className="flex items-center gap-4 rounded-xl border border-primary/30 bg-primary/5 p-4">
          <span className="relative w-14 h-14 shrink-0 rounded-full overflow-hidden border border-border">
            <Image
              quality={90}
              src={chosen.image}
              alt=""
              fill
              sizes="56px"
              className="object-cover"
              style={{ objectPosition: chosen.objectPosition ?? "center" }}
            />
          </span>
          <p className="text-sm text-muted-foreground">
            You&apos;re booking a trial with <strong className="text-foreground">{chosen.name}</strong>
            {chosen.teaches.length > 1 ? (
              <>, who teaches {chosen.teaches.join(" and ").toLowerCase()}. Check the instrument below, then choose a day and time.</>
            ) : (
              <> ({chosen.teaches[0].toLowerCase()}). Just choose a day and time below.</>
            )}
          </p>
        </div>
      )}

      {/* 1. Instrument */}
      <fieldset>
        <Legend n={1} title="Choose an instrument" />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {BOOKABLE_INSTRUMENTS.map((inst) => (
            <button
              key={inst}
              type="button"
              aria-pressed={form.instrument === inst}
              onClick={() => chooseInstrument(inst)}
              className={`py-3 px-4 rounded-xl border text-sm font-medium text-left transition-all ${
                form.instrument === inst
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
              }`}
            >
              {inst}
            </button>
          ))}
        </div>
      </fieldset>

      {/* 2. Instructor */}
      <fieldset>
        <Legend n={2} title="Choose an instructor" />
        {!form.instrument ? (
          <p className="text-sm text-muted-foreground">Pick an instrument first to see who teaches it.</p>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">
            {available.map((inst) => {
              const selected = form.instructor === inst.slug;
              return (
                <button
                  key={inst.slug}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => update("instructor", inst.slug)}
                  className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-all ${
                    selected ? "border-primary bg-primary/10" : "border-border hover:border-primary/40"
                  }`}
                >
                  <span className="relative w-14 h-14 shrink-0 rounded-full overflow-hidden border border-border">
                    <Image
                      quality={90}
                      src={inst.image}
                      alt=""
                      fill
                      sizes="56px"
                      className="object-cover"
                      style={{ objectPosition: inst.objectPosition ?? "center" }}
                    />
                  </span>
                  <span className="min-w-0">
                    <span className={`block text-sm font-semibold ${selected ? "text-primary" : "text-foreground"}`}>
                      {inst.name}
                    </span>
                    <span className="block text-xs text-muted-foreground">{inst.role}</span>
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              aria-pressed={form.instructor === NO_PREFERENCE}
              onClick={() => update("instructor", NO_PREFERENCE)}
              className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-all ${
                form.instructor === NO_PREFERENCE ? "border-primary bg-primary/10" : "border-border hover:border-primary/40"
              }`}
            >
              <span className="w-14 h-14 shrink-0 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-primary" />
              </span>
              <span>
                <span
                  className={`block text-sm font-semibold ${
                    form.instructor === NO_PREFERENCE ? "text-primary" : "text-foreground"
                  }`}
                >
                  No preference
                </span>
                <span className="block text-xs text-muted-foreground">We&apos;ll match you with the best fit</span>
              </span>
            </button>
          </div>
        )}
        {chosen && (
          <p className="text-xs text-muted-foreground mt-3">
            Want to know more first?{" "}
            <Link href={`/instructors/${chosen.slug}`} className="text-primary font-semibold hover:underline">
              Read {chosen.shortName}&apos;s profile
            </Link>
          </p>
        )}
      </fieldset>

      {/* 3. Time */}
      <fieldset>
        <Legend n={3} title="Pick a preferred time" />
        <div className="grid sm:grid-cols-[minmax(0,220px)_1fr] gap-4 sm:gap-6">
          <div>
            <label htmlFor="preferredDate" className={labelClass}>Day *</label>
            <input
              id="preferredDate"
              type="date"
              min={minDate}
              value={form.preferredDate}
              onChange={(e) => {
                const value = e.target.value;
                setForm((p) => ({
                  ...p,
                  preferredDate: value,
                  preferredTime: isWeekend(value) && p.preferredTime === WEEKEND_CLOSED ? "" : p.preferredTime,
                }));
              }}
              className={inputClass}
            />
          </div>
          <div>
            <span className={labelClass}>Time of day *</span>
            <div className="grid grid-cols-2 gap-2">
              {TIME_WINDOWS.map((w) => (
                <button
                  key={w.value}
                  type="button"
                  disabled={weekend && w.value === WEEKEND_CLOSED}
                  aria-pressed={form.preferredTime === w.value}
                  onClick={() => update("preferredTime", w.value)}
                  className={`py-2.5 px-3 rounded-xl border text-left transition-all disabled:opacity-40 disabled:pointer-events-none ${
                    form.preferredTime === w.value
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
                  }`}
                >
                  <span className="block text-sm font-semibold">{w.label}</span>
                  <span className="block text-xs opacity-80">
                    {weekend && w.label === "Morning" ? "10am – 12pm" : w.hint}
                  </span>
                </button>
              ))}
            </div>
            {weekend && (
              <p className="text-xs text-muted-foreground mt-2">Weekend lessons run 10am – 6pm.</p>
            )}
          </div>
        </div>
        <div className="mt-4">
          <label htmlFor="alternativeTime" className={labelClass}>Another time that works (optional)</label>
          <input
            id="alternativeTime"
            value={form.alternativeTime}
            onChange={(e) => update("alternativeTime", e.target.value)}
            placeholder="e.g. Any Saturday morning"
            className={inputClass}
          />
        </div>
      </fieldset>

      {/* 4. Contact */}
      <fieldset>
        <Legend n={4} title="Your details" />
        <div className="grid sm:grid-cols-2 gap-4">
          <Field id="name" label="Your name *" value={form.name} onChange={(v) => update("name", v)} placeholder="Ama Mensah" autoComplete="name" />
          <Field
            id="studentName"
            label="Student's name (if not you)"
            value={form.studentName}
            onChange={(v) => update("studentName", v)}
            placeholder="e.g. your child's name"
          />
          <Field id="phone" label="Phone / WhatsApp *" type="tel" value={form.phone} onChange={(v) => update("phone", v)} placeholder="026 000 0000" autoComplete="tel" />
          <Field id="email" label="Email (optional)" type="email" value={form.email} onChange={(v) => update("email", v)} placeholder="ama@example.com" autoComplete="email" />
          <div>
            <label htmlFor="age" className={labelClass}>Student&apos;s age</label>
            <select id="age" value={form.age} onChange={(e) => update("age", e.target.value)} className={inputClass}>
              <option value="">Select age range...</option>
              {["4–7 years", "8–12 years", "13–17 years", "18–25 years", "26–40 years", "41+ years"].map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="experience" className={labelClass}>Experience</label>
            <select id="experience" value={form.experience} onChange={(e) => update("experience", e.target.value)} className={inputClass}>
              <option value="">Select experience level...</option>
              {["Complete beginner", "Some experience (< 1 year)", "Intermediate (1–3 years)", "Advanced (3+ years)"].map((x) => (
                <option key={x} value={x}>{x}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="mt-4">
          <label htmlFor="notes" className={labelClass}>Anything we should know? (optional)</label>
          <textarea
            id="notes"
            rows={3}
            value={form.notes}
            onChange={(e) => update("notes", e.target.value)}
            placeholder="Goals, songs you'd love to play, lesson at home or at the studio..."
            className={`${inputClass} resize-none`}
          />
        </div>
      </fieldset>

      {/* Summary + submit */}
      <div className="border-t border-border pt-6">
        {form.instrument && (
          <div className="flex items-start gap-3 bg-background border border-border rounded-xl p-4 mb-5 text-sm">
            <CalendarCheck className="w-5 h-5 text-primary shrink-0 mt-0.5" />
            <p className="text-muted-foreground">
              <strong className="text-foreground">{form.instrument}</strong> trial
              {instructorLabel ? <> · <span className="text-foreground">{instructorLabel}</span></> : null}
              {form.preferredDate ? <> · <span className="text-foreground">{formatDate(form.preferredDate)}</span></> : null}
              {form.preferredTime ? <> · <span className="text-foreground">{timeLabel}</span></> : null}
            </p>
            <span className="ml-auto shrink-0 font-heading font-bold text-lg text-primary">GH₵50</span>
          </div>
        )}

        {error && (
          <div role="alert" className="mb-5 flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <p className="text-xs text-muted-foreground max-w-sm">
            The trial lesson is GH₵50. This is a request, not a confirmed booking. We&apos;ll contact you within 24
            hours to confirm the time.
          </p>
          <button
            type="submit"
            disabled={sending}
            className="inline-flex items-center justify-center gap-2 bg-primary text-primary-foreground font-bold px-7 py-3 rounded-full teal-glow hover:opacity-90 transition-all text-sm disabled:opacity-60 disabled:pointer-events-none"
          >
            {sending ? (
              <>Sending… <Loader2 className="w-4 h-4 animate-spin" /></>
            ) : (
              <>Request trial lesson <CheckCircle2 className="w-4 h-4" /></>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}

function Legend({ n, title }: { n: number; title: string }) {
  return (
    <legend className="flex items-center gap-3 mb-4">
      <span className="w-8 h-8 rounded-full bg-primary/10 border border-primary/30 text-primary text-sm font-bold flex items-center justify-center">
        {n}
      </span>
      <span className="font-heading font-bold text-xl text-foreground">{title}</span>
    </legend>
  );
}

function Field({
  id, label, type = "text", value, onChange, placeholder, autoComplete,
}: {
  id: string; label: string; type?: string; value: string;
  onChange: (v: string) => void; placeholder: string; autoComplete?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className={labelClass}>{label}</label>
      <input
        id={id}
        name={id}
        type={type}
        value={value}
        autoComplete={autoComplete}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={inputClass}
      />
    </div>
  );
}
