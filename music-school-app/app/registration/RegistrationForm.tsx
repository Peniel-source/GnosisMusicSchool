"use client";

import { ClosedStage, useSchoolReach, useSettings } from "@/components/SchoolSettings";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import StringsBand from "@/components/story/StringsBand";
import { shapeFor } from "@/lib/strings/shape";
import StaveProgress, { TUNE } from "@/components/forms/StaveProgress";
import SoundToggle from "@/components/forms/SoundToggle";
import { BotField, FormError, inputClass, Key, labelClass, pressClass, Sending, Ticket } from "@/components/forms/ui";
import { playNote } from "@/lib/sound";
import { submitNetlifyForm } from "@/lib/submitForm";

const instruments = [
  "Piano", "Vocals", "Guitar (Acoustic)", "Electric Guitar", "Bass Guitar",
  "Drums", "Saxophone", "Trumpet / Brass", "After-School Program",
];
const ages = ["6–7 years", "8–12 years", "13–17 years", "18–25 years", "26–40 years", "41+ years"];
const levels = ["Complete beginner", "Some experience (< 1 year)", "Intermediate (1–3 years)", "Advanced (3+ years)"];
const goals = [
  "Learn for fun", "Play at events / recitals", "Pursue music professionally",
  "Pass music exams", "Join a band", "Songwriting & production",
];

/** One question at a time. Each answer adds a note to the tune at the top. */
const questions = ["Instrument", "Name", "Experience", "Goals", "Contact", "Ticket"];
const LAST = questions.length - 1;
const EMAIL = /^\S+@\S+\.\S+$/;

export default function RegistrationForm() {
  const settings = useSettings();
  const reach = useSchoolReach();
  const [step, setStep] = useState(0);
  const [forward, setForward] = useState(true);
  const [pluck, setPluck] = useState(0);
  const [done, setDone] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [botField, setBotField] = useState("");
  const [form, setForm] = useState({
    firstName: "", lastName: "", email: "", phone: "", age: "",
    instrument: "", experience: "", goals: [] as string[], notes: "",
  });
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  // Each new question takes the focus, so keyboards and screen readers follow along.
  useEffect(() => {
    if (moved.current) heading.current?.focus({ preventScroll: true });
  }, [step, done]);

  const update = (field: keyof typeof form, value: string | string[]) => setForm((p) => ({ ...p, [field]: value }));
  const ring = (note: number) => {
    playNote(note);
    setPluck((n) => n + 1);
  };

  function problemWith(s: number) {
    if (s === 0 && !form.instrument) return "Choose an instrument to start with.";
    if (s === 1 && (!form.firstName.trim() || !form.lastName.trim())) return "Enter your first and last name.";
    if (s === 4 && !EMAIL.test(form.email.trim())) return "Check the email address, it needs to look like ama@example.com.";
    return null;
  }

  function go(to: number) {
    moved.current = true;
    setError(null);
    setForward(to > step);
    setStep(to);
  }

  function next() {
    const problem = problemWith(step);
    if (problem) return setError(problem);
    ring(TUNE[step].midi);
    go(step + 1);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    // Pressing Enter on an earlier question moves on instead of sending.
    if (step < LAST) return next();
    for (let s = 0; s < LAST; s++) {
      const problem = problemWith(s);
      if (problem) {
        go(s);
        return setError(problem);
      }
    }
    setSending(true);
    setError(null);
    try {
      await submitNetlifyForm("registration", { ...form, "bot-field": botField });
      moved.current = true;
      setDone(true);
      setPluck((n) => n + 1);
      TUNE.forEach((note, i) => playNote(note.midi, i * 0.16));
    } catch {
      setError(`We couldn't send your registration. Try again, or ${reach}.`);
    } finally {
      setSending(false);
    }
  }

  const name = form.firstName.trim();
  if (!settings.switches.registrationOpen && !done) return <ClosedStage title="Enrolment is closed for now" text="Our classes are full at the moment. Leave us a message and we'll tell you as soon as places open." />;

  const ticket = (
    <Ticket
      title={`${form.firstName} ${form.lastName}`.trim() || "Your name here"}
      price={`GH₵${settings.fees.intro}`}
      rows={[
        ["Playing", form.instrument],
        ["Age", form.age],
        ["Experience", form.experience],
        ["Here to", form.goals.join(", ")],
        ["Contact", form.phone ? `${form.email}, ${form.phone}` : form.email],
      ].filter((row): row is [string, string] => Boolean(row[1]))}
    />
  );

  return (
    <section data-stage className="stage relative isolate min-h-svh overflow-hidden">
      <StringsBand shape={done ? "wave" : shapeFor(form.instrument)} pluck={pluck} className="-z-20" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-background/55 lg:bg-transparent lg:bg-[linear-gradient(90deg,var(--background)_38%,transparent_66%)]" />

      <div className="mx-auto flex min-h-svh max-w-7xl flex-col px-4 pt-24 pb-10 sm:px-6 lg:px-8 lg:pt-28">
        {done ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="my-auto grid items-center gap-12 py-10 lg:grid-cols-2">
            <div>
              <h1 ref={heading} tabIndex={-1} className="text-[clamp(2.8rem,7vw,6rem)] leading-[0.95] font-semibold tracking-[-0.035em] outline-none">
                See you on stage, {name}
              </h1>
              <p className="mt-6 max-w-[46ch] text-lg leading-relaxed text-foreground/80">
                We&apos;ve got your registration. Within 24 hours we&apos;ll contact you at {form.email}
                {form.phone && ` or ${form.phone}`} to set up your first lesson.
              </p>
              <Link href="/" className={`${pressClass} mt-9`}>Back to the homepage</Link>
            </div>
            <motion.div
              initial={{ y: 260, rotate: 14, opacity: 0 }}
              animate={{ y: 0, rotate: -3, opacity: 1 }}
              transition={{ type: "spring", stiffness: 90, damping: 13, delay: 0.25 }}
              className="justify-self-center"
            >
              {ticket}
            </motion.div>
          </motion.div>
        ) : (
          <form onSubmit={submit} noValidate className="flex flex-1 flex-col lg:max-w-[36rem]">
            <BotField value={botField} onChange={setBotField} />
            <div className="flex items-center gap-5">
              <div className="flex-1"><StaveProgress labels={questions} at={step} onGo={go} /></div>
              <SoundToggle />
            </div>

            <div className="my-auto py-8">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={step}
                  initial={{ opacity: 0, x: forward ? 70 : -70 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: forward ? -50 : 50, transition: { duration: 0.16 } }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                >
                  <h1 ref={heading} tabIndex={-1} className="mb-7 text-[clamp(2.2rem,5vw,3.9rem)] leading-none font-semibold tracking-[-0.035em] text-balance outline-none">
                    {[
                      "What do you want to play?",
                      `${form.instrument || "Music"}, great choice. Who's playing?`,
                      `Have you played before${name ? `, ${name}` : ""}?`,
                      "What would you love to do with it?",
                      "Where can we reach you?",
                      "Here's your ticket",
                    ][step]}
                  </h1>

                  {step === 0 && (
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                      {instruments.map((inst, i) => (
                        <Key key={inst} on={form.instrument === inst} onClick={() => { update("instrument", inst); setError(null); ring(60 + [0, 2, 4, 5, 7, 9, 11, 12, 14][i]); }}>
                          {inst}
                        </Key>
                      ))}
                    </div>
                  )}

                  {step === 1 && (
                    <div className="space-y-6">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Text label="First name" name="firstName" autoComplete="given-name" value={form.firstName} onChange={(v) => update("firstName", v)} />
                        <Text label="Last name" name="lastName" autoComplete="family-name" value={form.lastName} onChange={(v) => update("lastName", v)} />
                      </div>
                      <fieldset>
                        <legend className={labelClass}>Age (optional)</legend>
                        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                          {ages.map((a, i) => (
                            <Key key={a} on={form.age === a} onClick={() => { update("age", form.age === a ? "" : a); ring(60 + i * 2); }}>{a}</Key>
                          ))}
                        </div>
                      </fieldset>
                    </div>
                  )}

                  {step === 2 && (
                    <div className="grid gap-2.5">
                      {levels.map((l, i) => (
                        <Key key={l} on={form.experience === l} onClick={() => { update("experience", l); ring(60 + i * 4); }} className="flex items-center justify-between gap-6">
                          {l}
                          <span aria-hidden className="flex items-end gap-1">
                            {levels.map((_, n) => <span key={n} className={`w-1.5 rounded-full bg-current ${n <= i ? "" : "opacity-25"}`} style={{ height: 8 + n * 5 }} />)}
                          </span>
                        </Key>
                      ))}
                    </div>
                  )}

                  {step === 3 && (
                    <>
                      <p className="-mt-3 mb-5 text-foreground/75">Pick as many as you like.</p>
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {goals.map((g, i) => (
                          <Key
                            key={g}
                            on={form.goals.includes(g)}
                            onClick={() => {
                              update("goals", form.goals.includes(g) ? form.goals.filter((x) => x !== g) : [...form.goals, g]);
                              ring(60 + [0, 4, 7, 9, 12, 16][i]);
                            }}
                          >
                            {g}
                          </Key>
                        ))}
                      </div>
                    </>
                  )}

                  {step === 4 && (
                    <div className="space-y-5">
                      <Text label="Email" name="email" type="email" autoComplete="email" placeholder="ama@example.com" value={form.email} onChange={(v) => update("email", v)} />
                      <Text label="Phone or WhatsApp (optional)" name="phone" type="tel" autoComplete="tel" placeholder="026 000 0000" value={form.phone} onChange={(v) => update("phone", v)} />
                    </div>
                  )}

                  {step === LAST && (
                    <div className="space-y-6">
                      {ticket}
                      <p className="max-w-md text-sm leading-relaxed text-foreground/75">
                        Your intro lesson is 45 minutes for GH₵{settings.fees.intro}. If you join, it counts towards your first month.
                      </p>
                      <div className="max-w-md">
                        <label htmlFor="notes" className={labelClass}>Anything your instructor should know? (optional)</label>
                        <textarea id="notes" name="notes" rows={2} value={form.notes} onChange={(e) => update("notes", e.target.value)} className={`${inputClass} resize-none`} />
                      </div>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
              {error && <div className="mt-6"><FormError>{error}</FormError></div>}
            </div>

            <div className="flex items-center gap-6">
              <button type="submit" disabled={sending} className={pressClass}>
                {step < LAST ? "Continue" : <Sending busy={sending}>Send my registration</Sending>}
              </button>
              {step > 0 && (
                <button type="button" onClick={() => go(step - 1)} className="font-medium text-foreground/75 transition-colors hover:text-foreground">
                  Back
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </section>
  );
}

function Text({ label, name, value, onChange, ...rest }: { label: string; name: string; value: string; onChange: (v: string) => void } & Omit<React.ComponentProps<"input">, "onChange">) {
  return (
    <div>
      <label htmlFor={name} className={labelClass}>{label}</label>
      <input id={name} name={name} value={value} onChange={(e) => onChange(e.target.value)} className={inputClass} {...rest} />
    </div>
  );
}
