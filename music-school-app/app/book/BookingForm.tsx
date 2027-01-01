"use client";

import { ClosedStage, useSchoolReach, useSettings } from "@/components/SchoolSettings";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { BotField, FormError, inputClass, Key, labelClass, pressClass, Sending, Ticket } from "@/components/forms/ui";
import StringsBand from "@/components/story/StringsBand";
import { shapeFor } from "@/lib/strings/shape";
import SoundToggle from "@/components/forms/SoundToggle";
import { hoursLabel, type Settings } from "@/lib/settings";
import { playNote } from "@/lib/sound";
import { submitNetlifyForm } from "@/lib/submitForm";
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

/** The school's opening hours on a date. Before a day is picked, a weekday's. */
function hoursOn(value: string, hours: Settings["hours"]) {
  if (!value) return hours.weekdays;
  const [y, m, d] = value.split("-").map(Number);
  const day = new Date(y, m - 1, d).getDay();
  return day === 0 ? hours.sunday : day === 6 ? hours.saturday : hours.weekdays;
}

/** The parts of a day the school is open, such as Morning, "10am – 12pm". */
function windowsOn(value: string, hours: Settings["hours"]) {
  const open = hoursOn(value, hours);
  return TIME_WINDOWS.map((w) => {
    const from = Math.max(w.from, open?.open ?? 0), to = Math.min(w.to, open?.close ?? 0);
    return { label: w.label as string, hint: to - from >= 30 ? hoursLabel({ open: from, close: to }) : null };
  });
}

export default function BookingForm({ instructors }: { instructors: Instructor[] }) {
  const settings = useSettings();
  const reach = useSchoolReach();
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
  const [pluck, setPluck] = useState(0);
  const ring = (note: number) => {
    playNote(note);
    setPluck((n) => n + 1);
  };

  function update<K extends keyof typeof form>(field: K, value: (typeof form)[K]) {
    setForm((p) => ({ ...p, [field]: value }));
  }

  function chooseInstrument(inst: BookableInstrument) {
    setForm((p) => {
      const keep = p.instructor && getInstructor(p.instructor)?.teaches.includes(inst);
      return { ...p, instrument: inst, instructor: keep ? p.instructor : "" };
    });
  }

  const windows = windowsOn(form.preferredDate, settings.hours);
  const shut = Boolean(form.preferredDate) && !hoursOn(form.preferredDate, settings.hours);
  const time = windows.find((w) => w.label === form.preferredTime && w.hint);
  const timeLabel = time ? `${time.label} (${time.hint})` : "";
  const available = form.instrument ? instructorsFor(instructors, form.instrument) : [];
  const chosen = getInstructor(form.instructor);
  const instructorLabel = chosen ? chosen.name : form.instructor === NO_PREFERENCE ? "No preference" : "";

  function validate(): string | null {
    if (!form.instrument) return "Please choose an instrument.";
    if (!form.instructor) return "Please choose an instructor, or pick “No preference”.";
    if (!form.preferredDate) return "Please choose a preferred day.";
    if (form.preferredDate < minDate) return "Please choose a day from tomorrow onwards.";
    if (shut) return "The school is closed on that day. Please pick another.";
    if (!time) return "Please choose a preferred time of day.";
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
      [60, 64, 67, 72].forEach((n, i) => playNote(n, i * 0.14));
      window.scrollTo({ top: 0, behavior: "instant" });
    } catch {
      setError(
        `Sorry, we couldn't send your request. Please try again, or ${reach}.`,
      );
    } finally {
      setSending(false);
    }
  }

  if (!settings.switches.bookingOpen && !done) return <ClosedStage title="Trial lessons are paused" text="We aren't taking new trial bookings just now. Leave us a message and we'll tell you when they open again." />;

  const ticket = (
    <Ticket
      title={form.studentName || form.name || "Trial lesson"}
      price={`GH₵${settings.fees.intro}`}
      rows={[
        ["Playing", form.instrument],
        ["With", instructorLabel],
        ["Day", formatDate(form.preferredDate)],
        ["Time", timeLabel],
      ]}
    />
  );

  if (done) {
    return (
      <section data-stage className="stage relative isolate flex min-h-svh items-center overflow-hidden">
        <StringsBand pluck={1} className="-z-10" />
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 pt-28 pb-16 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div>
            <h1 className="text-[clamp(2.8rem,6.5vw,5.6rem)] leading-[0.95] font-semibold tracking-[-0.035em] text-balance">Thanks, {form.name.split(" ")[0]}. We&apos;ll call you</h1>
            <p className="mt-6 max-w-[48ch] text-lg leading-relaxed text-foreground/80">
              We&apos;ll call or WhatsApp {form.phone} within 24 hours to agree the exact time. Your place isn&apos;t booked until then. Need it sooner? You can also {reach}.
            </p>
            <Link href="/" className={`${pressClass} mt-9`}>Back to the homepage</Link>
          </div>
          <motion.div
            initial={{ y: 260, rotate: 14, opacity: 0 }}
            animate={{ y: 0, rotate: -3, opacity: 1 }}
            transition={{ type: "spring", stiffness: 90, damping: 13, delay: 0.2 }}
            className="justify-self-center"
          >
            {ticket}
          </motion.div>
        </div>
      </section>
    );
  }

  return (
    <div className="lg:grid lg:grid-cols-[1fr_1.15fr]">
      {/* The stage: the strings become the chosen instrument and the ticket fills in. */}
      <section data-stage className="stage relative isolate overflow-hidden lg:sticky lg:top-0 lg:h-svh">
        <StringsBand shape={shapeFor(form.instrument)} centred pluck={pluck} className="-z-10 opacity-35 lg:opacity-100" />
        <div className="flex h-full flex-col justify-between gap-10 px-4 pt-28 pb-12 sm:px-6 lg:px-10">
          <div>
            <h1 className="text-[clamp(2.7rem,5.4vw,5.2rem)] leading-[0.95] font-semibold tracking-[-0.035em] text-balance">Book a trial lesson</h1>
            <p className="mt-5 max-w-[40ch] leading-relaxed text-foreground/80">Pick an instrument, an instructor and a time. We&apos;ll call or WhatsApp you to confirm.</p>
            <SoundToggle className="mt-6 bg-background/60" />
          </div>
          <div className="hidden lg:block">{ticket}</div>
        </div>
      </section>
    <form onSubmit={submit} noValidate className="paper mx-auto w-full max-w-3xl space-y-14 bg-background px-4 py-14 sm:px-8 lg:px-14 lg:py-28">
      <BotField value={botField} onChange={setBotField} />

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
          {BOOKABLE_INSTRUMENTS.map((inst, i) => (
            <Key key={inst} on={form.instrument === inst} onClick={() => { chooseInstrument(inst); ring(60 + [0, 2, 4, 5, 7, 9, 11, 12][i % 8]); }}>
              {inst}
            </Key>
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
                  onClick={() => { update("instructor", inst.slug); ring(64); }}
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
              onClick={() => { update("instructor", NO_PREFERENCE); ring(64); }}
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
            <label htmlFor="preferredDate" className={labelClass}>Day</label>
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
                  preferredTime: windowsOn(value, settings.hours).some((w) => w.label === p.preferredTime && w.hint) ? p.preferredTime : "",
                }));
              }}
              className={inputClass}
            />
          </div>
          <div>
            <span className={labelClass}>Time of day</span>
            <div className="grid grid-cols-2 gap-2">
              {windows.map((w) => (
                <Key key={w.label} on={form.preferredTime === w.label} disabled={!w.hint} onClick={() => { update("preferredTime", w.label); ring(67); }}>
                  <span className="block">{w.label}</span>
                  <span className="block text-sm opacity-80">{w.hint ?? "Closed"}</span>
                </Key>
              ))}
            </div>
            {shut && <p className="text-sm text-foreground mt-2">The school is closed on that day. Please pick another.</p>}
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
          <Field id="name" label="Your name" value={form.name} onChange={(v) => update("name", v)} placeholder="Ama Mensah" autoComplete="name" />
          <Field
            id="studentName"
            label="Student's name (if not you)"
            value={form.studentName}
            onChange={(v) => update("studentName", v)}
            placeholder="e.g. your child's name"
          />
          <Field id="phone" label="Phone / WhatsApp" type="tel" value={form.phone} onChange={(v) => update("phone", v)} placeholder="026 000 0000" autoComplete="tel" />
          <Field id="email" label="Email (optional)" type="email" value={form.email} onChange={(v) => update("email", v)} placeholder="ama@example.com" autoComplete="email" />
          <div>
            <label htmlFor="age" className={labelClass}>Student&apos;s age</label>
            <select id="age" value={form.age} onChange={(e) => update("age", e.target.value)} className={inputClass}>
              <option value="">Select age range...</option>
              {["6–7 years", "8–12 years", "13–17 years", "18–25 years", "26–40 years", "41+ years"].map((a) => (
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

      <div className="space-y-6 border-t border-border pt-10">
        <div className="lg:hidden">{ticket}</div>
        <FormError>{error}</FormError>
        <p className="max-w-[56ch] text-sm leading-relaxed text-muted-foreground">
          The trial lesson is GH₵{settings.fees.intro}. This is a request, not a confirmed booking. We&apos;ll contact you within 24 hours to confirm the time.
        </p>
        <button type="submit" disabled={sending} className={pressClass}>
          <Sending busy={sending}>Request trial lesson</Sending>
        </button>
      </div>
    </form>
    </div>
  );
}

function Legend({ n, title }: { n: number; title: string }) {
  return (
    <legend className="mb-5 flex items-baseline gap-3 text-2xl font-semibold tracking-tight text-foreground lg:text-3xl">
      <span className="text-primary">{n}</span> {title}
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
