"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, ArrowRight, ArrowLeft, Music, User, Target, Clock, AlertCircle } from "lucide-react";
import Link from "next/link";
import { createClient as createSupabaseClient } from "@/lib/supabase/client";
import { submitEnrollment, initiateEnrollment, completeEnrollment, cancelUnconfirmedSignup } from "@/app/actions/enrollment";

type Instrument = { id: string; name: string };

const goals = [
  "Learn for fun", "Play at events / recitals",
  "Pursue music professionally", "Pass music exams",
  "Join a band", "Songwriting & production",
];

const steps = [
  { label: "Student Info",       icon: User },
  { label: "Goals & Instrument", icon: Target },
  { label: "Confirm",            icon: CheckCircle2 },
];

const PLANS = [
  { value: "1", label: "Once a week",  price: "GH₵450/mo" },
  { value: "2", label: "Twice a week", price: "GH₵700/mo" },
];

const MODES = [
  { value: "STUDIO",       label: "Studio lessons", desc: "Come to our studio" },
  { value: "HOME_TUITION", label: "Home tuition",   desc: "Instructor comes to you" },
  { value: "ONLINE",       label: "Online",          desc: "Via Zoom or Google Meet" },
];

const CONFIRMATION_SECS = 120;

function fmt(secs: number) {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function RegistrationForm({
  instruments,
  isAuthenticated = false,
  currentEmail,
}: {
  instruments: Instrument[];
  isAuthenticated?: boolean;
  currentEmail?: string;
}) {
  const router = useRouter();

  const [step, setStep]       = useState(0);
  const [done, setDone]       = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState<string | null>(null);
  const [isMinor, setIsMinor] = useState(false);

  // Email-confirmation flow states
  const [pendingConfirmation, setPendingConfirmation] = useState(false);
  const [emailConfirmed, setEmailConfirmed]           = useState(false);
  const [expired, setExpired]                         = useState(false);
  const [supabaseUid, setSupabaseUid]                 = useState<string | null>(null);
  const [countdown, setCountdown]                     = useState(CONFIRMATION_SECS);
  const [enrollmentComplete, setEnrollmentComplete]   = useState(false);

  const [form, setForm] = useState({
    firstName: "", lastName: "", email: currentEmail ?? "", phone: "",
    dateOfBirth: "",
    password: "", passwordConfirm: "",
    guardianFirstName: "", guardianLastName: "",
    guardianEmail: "", guardianPhone: "",
    instrumentId: "", instrumentName: "",
    plan: "", mode: "",
    experience: "", goals: [] as string[], notes: "",
  });

  useEffect(() => {
    if (currentEmail) setForm((prev) => ({ ...prev, email: currentEmail }));
  }, [currentEmail]);

  // ── Countdown ticker ──────────────────────────────────────────────────────
  useEffect(() => {
    if (!pendingConfirmation || emailConfirmed || expired) return;
    if (countdown <= 0) {
      if (supabaseUid) cancelUnconfirmedSignup(supabaseUid).finally(() => setExpired(true));
      else setExpired(true);
      return;
    }
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown, pendingConfirmation, emailConfirmed, expired, supabaseUid]);

  // ── Detect email confirmation via Supabase auth state change ─────────────
  // Fires when the user clicks the confirmation link in any tab in the browser.
  // We match session.user.id === supabaseUid so a stale session from a previous
  // login doesn't immediately skip the countdown (onAuthStateChange fires
  // SIGNED_IN with the existing session on first subscribe).
  useEffect(() => {
    if (!pendingConfirmation || emailConfirmed || expired || !supabaseUid) return;
    const supabase = createSupabaseClient();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session?.user?.id === supabaseUid) {
        setEmailConfirmed(true);
      }
    });
    return () => subscription.unsubscribe();
  }, [pendingConfirmation, supabaseUid, emailConfirmed, expired]);

  function update(field: string, value: string | string[]) {
    setForm((p) => ({ ...p, [field]: value }));
  }

  function toggleGoal(g: string) {
    setForm((p) => ({
      ...p,
      goals: p.goals.includes(g) ? p.goals.filter((x) => x !== g) : [...p.goals, g],
    }));
  }

  function handleDobChange(value: string) {
    update("dateOfBirth", value);
    const age = Math.floor((Date.now() - new Date(value).getTime()) / (1000 * 60 * 60 * 24 * 365.25));
    setIsMinor(age < 18);
  }

  function next() { setStep((s) => Math.min(s + 1, 2)); }

  function handleContinue() { next(); }

  // ── Auto-initiate account creation when step 2 is reached ────────────────
  // Runs once when the user arrives on the Confirm step. For authenticated
  // users there's nothing to do here — they submit directly.
  useEffect(() => {
    if (step !== 2 || isAuthenticated || pendingConfirmation) return;

    let cancelled = false;

    async function initiate() {
      setLoading(true);
      setError(null);
      // eslint-disable-next-line react-hooks/exhaustive-deps
      const result = await initiateEnrollment(buildFormData());
      if (cancelled) return;
      setLoading(false);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if ((result as any)?.error) {
        setError((result as any).error);
        return;
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if ((result as any)?.supabaseUid) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        setSupabaseUid((result as any).supabaseUid);
        setPendingConfirmation(true);
        setCountdown(CONFIRMATION_SECS);
      }
    }

    initiate();
    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  function back() {
    setError(null);
    if (pendingConfirmation && !expired) {
      // Reset pending state and go back to step 1 to re-trigger account creation
      setPendingConfirmation(false);
      setEmailConfirmed(false);
      setCountdown(CONFIRMATION_SECS);
      setSupabaseUid(null);
      setStep(1);
    } else {
      setStep((s) => Math.max(s - 1, 0));
    }
  }

  function resetAll() {
    setStep(0);
    setDone(false);
    setLoading(false);
    setError(null);
    setIsMinor(false);
    setPendingConfirmation(false);
    setEmailConfirmed(false);
    setExpired(false);
    setSupabaseUid(null);
    setCountdown(CONFIRMATION_SECS);
    setEnrollmentComplete(false);
    setForm({
      firstName: "", lastName: "", email: currentEmail ?? "", phone: "",
      dateOfBirth: "",
      password: "", passwordConfirm: "",
      guardianFirstName: "", guardianLastName: "",
      guardianEmail: "", guardianPhone: "",
      instrumentId: "", instrumentName: "",
      plan: "", mode: "",
      experience: "", goals: [],  notes: "",
    });
  }

  function buildFormData() {
    const fd = new FormData();
    fd.append("firstName",         form.firstName);
    fd.append("lastName",          form.lastName);
    fd.append("email",             form.email);
    fd.append("phone",             form.phone);
    fd.append("dateOfBirth",       form.dateOfBirth);
    if (!isAuthenticated) {
      fd.append("password",        form.password);
      fd.append("passwordConfirm", form.passwordConfirm);
    }
    fd.append("instrumentId",      form.instrumentId);
    fd.append("plan",              form.plan);
    fd.append("mode",              form.mode);
    fd.append("guardianFirstName", form.guardianFirstName);
    fd.append("guardianLastName",  form.guardianLastName);
    fd.append("guardianEmail",     form.guardianEmail);
    fd.append("guardianPhone",     form.guardianPhone);
    return fd;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (step < 2) return;
    if (pendingConfirmation && !emailConfirmed) return;

    setLoading(true);
    setError(null);

    // ── New user: email confirmed → create DB records → go to portal ──────
    if (emailConfirmed && supabaseUid) {
      const result = await completeEnrollment(buildFormData(), supabaseUid);
      if ((result as any)?.error) {
        setError((result as any).error);
        setLoading(false);
      } else {
        // Redirect straight to portal after email confirmation and record creation
        window.location.href = "/portal";
      }
      return;
    }

    // ── Authenticated user: submit enrollment directly ────────────────────
    if (isAuthenticated) {
      const result = await (isAuthenticated ? submitEnrollment(formData) : initiateEnrollment(formData));

      if (result?.error) {
        setError(result.error);
        setLoading(false);
      } else {
        // Redirect straight to portal for authenticated users
        window.location.href = "/portal";
      }
      return;
    }
  }

  // ── Expired screen ────────────────────────────────────────────────────────
  if (expired) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center pt-20 px-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center max-w-lg"
        >
          <div className="w-20 h-20 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center mx-auto mb-6">
            <Clock className="w-10 h-10 text-red-500" />
          </div>
          <h2 className="font-heading font-black text-4xl text-foreground mb-4">Confirmation Expired</h2>
          <p className="text-muted-foreground mb-8 leading-relaxed">
            The 2-minute confirmation window passed without a response. Your registration attempt
            has been cleared. Please start again — it only takes a moment.
          </p>
          <button
            onClick={resetAll}
            className="inline-flex items-center gap-2 bg-primary text-primary-foreground font-bold px-8 py-3 rounded-full teal-glow hover:opacity-90 transition-all"
          >
            Start Registration Again <ArrowRight className="w-4 h-4" />
          </button>
        </motion.div>
      </div>
    );
  }

  // ── Enrollment complete (new user after confirmation) ─────────────────────
  if (enrollmentComplete) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center pt-20 px-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center max-w-lg"
        >
          <div className="w-20 h-20 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center mx-auto mb-6 teal-glow">
            <CheckCircle2 className="w-10 h-10 text-primary" />
          </div>
          <h2 className="font-heading font-black text-4xl text-foreground mb-4">You&apos;re Enrolled!</h2>
          <p className="text-muted-foreground mb-8 leading-relaxed">
            Your enrollment has been received. Log in to access your student portal and track your progress.
          </p>
          <Link
            href="/login"
            className="inline-flex items-center gap-2 bg-primary text-primary-foreground font-bold px-8 py-3 rounded-full teal-glow hover:opacity-90 transition-all"
          >
            Log In to Portal <ArrowRight className="w-4 h-4" />
          </Link>
        </motion.div>
      </div>
    );
  }

  // ── Authenticated success ─────────────────────────────────────────────────
  if (done) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center pt-20 px-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center max-w-lg"
        >
          <div className="w-20 h-20 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center mx-auto mb-6 teal-glow">
            <CheckCircle2 className="w-10 h-10 text-primary" />
          </div>
          <h2 className="font-heading font-black text-4xl text-foreground mb-4">Enrollment Submitted!</h2>
          <p className="text-muted-foreground mb-8 leading-relaxed">
            Your enrollment has been received. Our team will review it and contact you soon.
          </p>
          <Link
            href="/portal"
            className="inline-flex items-center gap-2 bg-primary text-primary-foreground font-bold px-8 py-3 rounded-full teal-glow hover:opacity-90 transition-all"
          >
            Go to Portal <ArrowRight className="w-4 h-4" />
          </Link>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pt-24 pb-16 px-4">
      <div className="max-w-2xl mx-auto">

        {/* Header */}
        <div className="text-center mb-10">
          <span className="inline-block bg-primary/10 border border-primary/30 text-primary text-xs font-semibold uppercase tracking-widest px-4 py-2 rounded-full mb-4">
            {isAuthenticated ? "Complete Your Enrollment" : "Book Intro Lesson — GH₵47"}
          </span>
          <h1 className="font-heading font-black text-4xl text-foreground mb-2">
            {isAuthenticated ? "Tell Us About Your Musical Goals" : "Start Your Journey"}
          </h1>
          <p className="text-muted-foreground">
            {isAuthenticated
              ? "Let's match you with the perfect instructor for your goals."
              : "Complete the form below and we'll match you with the perfect instructor."}
          </p>
        </div>

        {/* Progress bar */}
        <div className="flex items-center justify-between mb-10 relative">
          <div className="absolute top-5 left-0 right-0 h-px bg-border -z-0" />
          <div
            className="absolute top-5 left-0 h-px bg-primary transition-all duration-500 -z-0"
            style={{ width: `${(step / 2) * 100}%` }}
          />
          {steps.map((s, i) => (
            <div key={s.label} className="flex flex-col items-center gap-2 z-10">
              <div className={`w-10 h-10 rounded-full border-2 flex items-center justify-center transition-all duration-300 ${
                i < step
                  ? "bg-primary border-primary text-primary-foreground"
                  : i === step
                  ? "bg-background border-primary text-primary"
                  : "bg-background border-border text-muted-foreground"
              }`}>
                {i < step ? <CheckCircle2 className="w-5 h-5" /> : <s.icon className="w-4 h-4" />}
              </div>
              <span className={`text-xs font-medium hidden sm:block ${i === step ? "text-primary" : "text-muted-foreground"}`}>
                {s.label}
              </span>
            </div>
          ))}
        </div>

        {/* Form card */}
        <div className="bg-surface border border-border rounded-2xl p-8">
          <form onSubmit={submit}>
            <AnimatePresence mode="wait">

              {/* ── Step 0: Student Info ── */}
              {step === 0 && (
                <motion.div key="step0" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.25 }} className="space-y-4">
                  <div className="flex items-center gap-2 mb-6">
                    <Music className="w-5 h-5 text-primary" />
                    <h2 className="font-heading font-bold text-xl text-foreground">Tell Us About Yourself</h2>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <Field label="First Name *" name="firstName" value={form.firstName} onChange={(v) => update("firstName", v)} placeholder="Jane" required />
                    <Field label="Last Name *"  name="lastName"  value={form.lastName}  onChange={(v) => update("lastName", v)}  placeholder="Smith" required />
                  </div>

                  {isAuthenticated ? (
                    <div>
                      <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Email Address</label>
                      <input type="email" value={form.email} disabled
                        className="w-full bg-surface border border-border rounded-xl px-4 py-3 text-sm text-foreground focus:outline-none transition-colors" />
                      <p className="text-xs text-muted-foreground mt-2">You are logged in with this email.</p>
                    </div>
                  ) : (
                    <Field label="Email Address *" name="email" type="email" value={form.email} onChange={(v) => update("email", v)} placeholder="jane@example.com" required />
                  )}

                  <Field label="Phone Number *" name="phone" type="tel" value={form.phone} onChange={(v) => update("phone", v)} placeholder="026 000 0000" required />

                  {!isAuthenticated && (
                    <div className="grid sm:grid-cols-2 gap-4">
                      <Field label="Password *"         name="password"        type="password" value={form.password}        onChange={(v) => update("password", v)}        placeholder="At least 6 characters" required />
                      <Field label="Confirm Password *" name="passwordConfirm" type="password" value={form.passwordConfirm} onChange={(v) => update("passwordConfirm", v)} placeholder="Repeat your password"    required />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Date of Birth *</label>
                    <input type="date" required value={form.dateOfBirth} onChange={(e) => handleDobChange(e.target.value)}
                      className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm text-foreground focus:outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/30 transition-colors" />
                  </div>

                  {isMinor && (
                    <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
                      className="border border-primary/30 bg-primary/5 rounded-xl p-5 space-y-4">
                      <p className="text-xs font-semibold text-primary uppercase tracking-wider">Parent / Guardian — required for students under 18</p>
                      <div className="grid sm:grid-cols-2 gap-4">
                        <Field label="Guardian First Name *" name="guardianFirstName" value={form.guardianFirstName} onChange={(v) => update("guardianFirstName", v)} placeholder="John" required />
                        <Field label="Guardian Last Name"    name="guardianLastName"  value={form.guardianLastName}  onChange={(v) => update("guardianLastName", v)}  placeholder="Smith" />
                      </div>
                      <Field label="Guardian Email" name="guardianEmail" type="email" value={form.guardianEmail} onChange={(v) => update("guardianEmail", v)} placeholder="parent@example.com" />
                      <Field label="Guardian Phone *" name="guardianPhone" type="tel" value={form.guardianPhone} onChange={(v) => update("guardianPhone", v)} placeholder="026 000 0000" required />
                    </motion.div>
                  )}
                </motion.div>
              )}

              {/* ── Step 1: Instrument + Goals ── */}
              {step === 1 && (
                <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.25 }} className="space-y-6">
                  <div className="flex items-center gap-2 mb-2">
                    <Target className="w-5 h-5 text-primary" />
                    <h2 className="font-heading font-bold text-xl text-foreground">Your Instrument &amp; Goals</h2>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Choose Your Instrument *</label>
                    <div className="grid grid-cols-2 gap-2">
                      {instruments.map((inst) => (
                        <button key={inst.id} type="button"
                          onClick={() => { update("instrumentId", inst.id); update("instrumentName", inst.name); }}
                          className={`py-2.5 px-3 rounded-xl border text-sm font-medium text-left transition-all ${
                            form.instrumentId === inst.id ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
                          }`}>
                          {inst.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Experience Level</label>
                    <select value={form.experience} onChange={(e) => update("experience", e.target.value)}
                      className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm text-foreground focus:outline-none focus:border-primary/60 transition-colors">
                      <option value="">Select experience level...</option>
                      {["Complete beginner", "Some experience (< 1 year)", "Intermediate (1–3 years)", "Advanced (3+ years)"].map((e) => (
                        <option key={e} value={e}>{e}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Your Goals (select all that apply)</label>
                    <div className="grid grid-cols-2 gap-2">
                      {goals.map((g) => (
                        <button key={g} type="button" onClick={() => toggleGoal(g)}
                          className={`py-2.5 px-3 rounded-xl border text-sm font-medium text-left transition-all ${
                            form.goals.includes(g) ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
                          }`}>
                          {g}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Lessons per week *</label>
                    <div className="grid grid-cols-2 gap-3">
                      {PLANS.map((plan) => (
                        <button key={plan.value} type="button" onClick={() => update("plan", plan.value)}
                          className={`py-3 px-4 rounded-xl border text-sm font-medium text-left transition-all ${
                            form.plan === plan.value ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
                          }`}>
                          <p className="font-semibold">{plan.label}</p>
                          <p className="text-xs mt-0.5 opacity-70">{plan.price}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Lesson format *</label>
                    <div className="space-y-2">
                      {MODES.map((m) => (
                        <button key={m.value} type="button" onClick={() => update("mode", m.value)}
                          className={`w-full py-3 px-4 rounded-xl border text-sm font-medium text-left transition-all ${
                            form.mode === m.value ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
                          }`}>
                          <p className="font-semibold">{m.label}</p>
                          <p className="text-xs mt-0.5 opacity-70">{m.desc}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}

              {/* ── Step 2: Confirm ── */}
              {step === 2 && (
                <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.25 }} className="space-y-6">
                  <div className="flex items-center gap-2 mb-2">
                    <CheckCircle2 className="w-5 h-5 text-primary" />
                    <h2 className="font-heading font-bold text-xl text-foreground">Confirm Your Details</h2>
                  </div>

                  <div className="bg-background border border-border rounded-xl p-5 space-y-3">
                    {[
                      { label: "Name",         value: `${form.firstName} ${form.lastName}` },
                      { label: "Email",         value: form.email },
                      { label: "Phone",         value: form.phone || "—" },
                      { label: "Date of Birth", value: form.dateOfBirth || "—" },
                      { label: "Instrument",    value: form.instrumentName || "—" },
                      { label: "Plan",          value: form.plan === "1" ? "Once a week — GH₵450/mo" : form.plan === "2" ? "Twice a week — GH₵700/mo" : "—" },
                      { label: "Format",        value: MODES.find((m) => m.value === form.mode)?.label || "—" },
                      { label: "Experience",    value: form.experience || "—" },
                      { label: "Goals",         value: form.goals.length ? form.goals.join(", ") : "—" },
                    ].map(({ label, value }) => (
                      <div key={label} className="flex justify-between gap-4 text-sm">
                        <span className="text-muted-foreground shrink-0">{label}</span>
                        <span className="text-foreground text-right">{value}</span>
                      </div>
                    ))}
                  </div>

                  <div className="bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/30 rounded-xl p-5">
                    <div className="flex justify-between items-center mb-2">
                      <span className="font-semibold text-foreground">Intro Lesson (45 min)</span>
                      <span className="font-heading font-bold text-2xl text-primary">GH₵47</span>
                    </div>
                    <p className="text-xs text-muted-foreground">Credit applied toward first membership month if you join.</p>
                  </div>

                  {/* Email confirmation pending */}
                  {pendingConfirmation && !emailConfirmed && (
                    <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-5 space-y-3">
                      <div className="flex items-start gap-3">
                        <Clock className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold text-amber-600 text-sm">Check your inbox at <span className="font-bold">{form.email}</span></p>
                          <p className="text-amber-600/80 text-xs mt-1">Click the confirmation link in the email. This page will update automatically once confirmed.</p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between bg-amber-500/10 rounded-lg px-4 py-2">
                        <span className="text-xs text-amber-600 font-medium">Time remaining</span>
                        <span className={`font-mono font-bold text-lg ${countdown <= 30 ? "text-red-500" : "text-amber-600"}`}>
                          {fmt(countdown)}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Email confirmed */}
                  {emailConfirmed && (
                    <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 flex items-center gap-3">
                      <CheckCircle2 className="w-5 h-5 text-green-500 shrink-0" />
                      <div>
                        <p className="font-semibold text-green-600 text-sm">Email confirmed!</p>
                        <p className="text-green-600/80 text-xs mt-0.5">Click &quot;Complete Enrollment&quot; below to finish.</p>
                      </div>
                    </div>
                  )}

                  {/* Error */}
                  {error && (
                    <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 flex items-start gap-3 text-sm text-red-400">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <div>
                        {error}
                        {error.toLowerCase().includes("already") && (
                          <div className="mt-2">
                            <Link href="/login" className="text-primary font-bold hover:underline underline-offset-4">Log in to your account →</Link>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Additional Notes</label>
                    <textarea rows={3} value={form.notes} onChange={(e) => update("notes", e.target.value)}
                      placeholder="Anything you'd like your instructor to know..."
                      className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/60 transition-colors resize-none" />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Navigation */}
            <div className="flex justify-between items-center mt-8 pt-6 border-t border-border">
              <button type="button" onClick={back} disabled={step === 0 && !pendingConfirmation}
                className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground disabled:opacity-30 disabled:pointer-events-none transition-colors">
                <ArrowLeft className="w-4 h-4" />
                {pendingConfirmation && !emailConfirmed ? "Edit Details" : "Back"}
              </button>

              {step < 2 ? (
                <button type="button" onClick={handleContinue} disabled={loading}
                  className="inline-flex items-center gap-2 bg-primary text-primary-foreground font-bold px-6 py-2.5 rounded-full teal-glow hover:opacity-90 transition-all text-sm disabled:opacity-60 disabled:cursor-not-allowed">
                  <>Continue <ArrowRight className="w-4 h-4" /></>
                </button>
              ) : !isAuthenticated && !pendingConfirmation && !emailConfirmed && loading ? (
                // Step 2 is creating the account + sending email
                <button type="button" disabled
                  className="inline-flex items-center gap-2 bg-primary/20 text-primary font-bold px-6 py-2.5 rounded-full text-sm cursor-not-allowed opacity-80">
                  <Clock className="w-4 h-4 animate-spin" /> Sending confirmation…
                </button>
              ) : !isAuthenticated && pendingConfirmation && !emailConfirmed ? (
                // New user waiting for email confirmation
                <button type="button" disabled
                  className="inline-flex items-center gap-2 bg-amber-500/20 text-amber-600 font-bold px-6 py-2.5 rounded-full text-sm cursor-not-allowed opacity-80">
                  <Clock className="w-4 h-4" /> Awaiting confirmation… {fmt(countdown)}
                </button>
              ) : !isAuthenticated && emailConfirmed ? (
                // New user confirmed — complete enrollment
                <button type="submit" disabled={loading}
                  className="inline-flex items-center gap-2 bg-green-600 text-white font-bold px-6 py-2.5 rounded-full hover:opacity-90 transition-all text-sm disabled:opacity-50 disabled:cursor-not-allowed">
                  {loading ? "Completing…" : <> Complete Enrollment <CheckCircle2 className="w-4 h-4" /> </>}
                </button>
              ) : (
                // Authenticated user — direct submit
                <button type="submit" disabled={loading}
                  className="inline-flex items-center gap-2 bg-primary text-primary-foreground font-bold px-6 py-2.5 rounded-full teal-glow hover:opacity-90 transition-all text-sm disabled:opacity-50 disabled:cursor-not-allowed">
                  {loading ? "Submitting…" : <> Book My Intro — GH₵47 <CheckCircle2 className="w-4 h-4" /> </>}
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

function Field({
  label, name, type = "text", value, onChange, placeholder, required,
}: {
  label: string; name: string; type?: string; value: string;
  onChange: (v: string) => void; placeholder: string; required?: boolean;
}) {
  return (
    <div>
      <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">{label}</label>
      <input type={type} name={name} required={required} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/30 transition-colors" />
    </div>
  );
}
