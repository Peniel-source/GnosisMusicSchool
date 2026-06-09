"use client";

import { useMemo, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, ArrowRight, ArrowLeft, Music, User, Target, AlertCircle } from "lucide-react";
import Link from "next/link";
import { submitEnrollment } from "@/app/actions/enrollment";

type Instrument = { id: string; name: string };

type RegistrationFormValues = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  guardianFirstName: string;
  guardianLastName: string;
  guardianEmail: string;
  guardianPhone: string;
  instrumentId: string;
  instrumentName: string;
  plan: string;
  mode: string;
  experience: string;
  goals: string[];
  notes: string;
};

const createInitialForm = (currentEmail = ""): RegistrationFormValues => ({
  firstName: "",
  lastName: "",
  email: currentEmail,
  phone: "",
  dateOfBirth: "",
  guardianFirstName: "",
  guardianLastName: "",
  guardianEmail: "",
  guardianPhone: "",
  instrumentId: "",
  instrumentName: "",
  plan: "",
  mode: "",
  experience: "",
  goals: [],
  notes: "",
});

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
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const [form, setForm] = useState<RegistrationFormValues>(() => {
    const initial = createInitialForm(currentEmail);

    if (typeof window === "undefined") {
      return initial;
    }

    const saved = localStorage.getItem("enrollment_form");
    if (!saved) {
      return initial;
    }

    try {
      const parsed = JSON.parse(saved) as Partial<RegistrationFormValues>;
      return { ...initial, ...parsed, email: currentEmail ?? parsed.email ?? initial.email };
    } catch (e) {
      console.error("Failed to parse saved form", e);
      return initial;
    }
  });

  const isMinor = useMemo(() => {
    if (!form.dateOfBirth) {
      return false;
    }

    const dob = new Date(form.dateOfBirth);
    const age = Math.floor((Date.now() - dob.getTime()) / (1000 * 60 * 60 * 24 * 365.25));
    return age < 18;
  }, [form.dateOfBirth]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("enrollment_form", JSON.stringify(form));
    }
  }, [form]);

  const emailValue = currentEmail ?? form.email;

  function update(field: keyof RegistrationFormValues, value: string | string[]) {
    setForm((prev: RegistrationFormValues) => ({
      ...prev,
      [field]: value,
    } as RegistrationFormValues));
  }

  function toggleGoal(g: string) {
    setForm((prev: RegistrationFormValues) => ({
      ...prev,
      goals: prev.goals.includes(g)
        ? prev.goals.filter((x: string) => x !== g)
        : [...prev.goals, g],
    }));
  }

  function handleDobChange(value: string) {
    update("dateOfBirth", value);
  }

  function next() { setStep((s) => Math.min(s + 1, 2)); }
  function back() { setStep((s) => Math.max(s - 1, 0)); }

  function buildFormData() {
    const fd = new FormData();
    fd.append("firstName",         form.firstName);
    fd.append("lastName",          form.lastName);
    fd.append("email",             emailValue);
    fd.append("phone",             form.phone);
    fd.append("dateOfBirth",       form.dateOfBirth);
    fd.append("instrumentId",      form.instrumentId);
    fd.append("plan",              form.plan);
    fd.append("mode",              form.mode);
    fd.append("guardianFirstName", form.guardianFirstName);
    fd.append("guardianLastName",  form.guardianLastName);
    fd.append("guardianEmail",     form.guardianEmail);
    fd.append("guardianPhone",     form.guardianPhone);
    fd.append("experience",        form.experience);
    fd.append("goals",             JSON.stringify(form.goals));
    fd.append("notes",              form.notes);
    return fd;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (step < 2) return;
    if (!isAuthenticated) {
      router.push("/signup?returnTo=/registration");
      return;
    }

    setLoading(true);
    setError(null);
    setFieldErrors({});

    const result = await submitEnrollment(buildFormData());

    if (result?.error) {
      setError(result.error);
      if (result.fields) setFieldErrors(result.fields);
      setLoading(false);
    } else {
      localStorage.removeItem("enrollment_form");
      // Success is handled by redirect in server action
    }
  }

  return (
    <div className="min-h-screen bg-background pt-24 pb-16 px-4">
      <div className="max-w-2xl mx-auto">

        {/* Header */}
        <div className="text-center mb-10">
          <span className="inline-block bg-primary/10 border border-primary/30 text-primary text-xs font-semibold uppercase tracking-widest px-4 py-2 rounded-full mb-4">
            Book Intro Lesson — GH₵47
          </span>
          <h1 className="font-heading font-black text-4xl text-foreground mb-2">
            Start Your Journey
          </h1>
          <p className="text-muted-foreground">
            Complete the form below and we&apos;ll match you with the perfect instructor.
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
                      <input type="email" value={emailValue} disabled
                        className="w-full bg-surface border border-border rounded-xl px-4 py-3 text-sm text-foreground focus:outline-none transition-colors" />
                      <p className="text-xs text-muted-foreground mt-2">You are logged in with this email.</p>
                    </div>
                  ) : (
                    <Field label="Email Address *" name="email" type="email" value={emailValue} onChange={(v) => update("email", v)} placeholder="jane@example.com" required />
                  )}

                  <Field label="Phone Number *" name="phone" type="tel" value={form.phone} onChange={(v) => update("phone", v)} placeholder="026 000 0000" required />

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

                  {!isAuthenticated && (
                    <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 flex items-start gap-3 text-sm text-amber-600">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <div>
                        You&apos;ll be asked to create an account after clicking &quot;Continue to Checkout&quot;.
                      </div>
                    </div>
                  )}

                  <div className="bg-background border border-border rounded-xl p-5 space-y-3">
                    {[
                      { label: "Name",         value: `${form.firstName} ${form.lastName}` },
                      { label: "Email",         value: emailValue },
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

                  {/* Error */}
                  {error && (
                    <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 flex items-start gap-3 text-sm text-red-400">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <p className="font-bold mb-1">{error}</p>
                        {Object.keys(fieldErrors).length > 0 && (
                          <ul className="list-disc list-inside space-y-0.5 opacity-90">
                            {Object.entries(fieldErrors).map(([field, messages]) => (
                              <li key={field}>
                                <span className="capitalize">{field.replace(/([A-Z])/g, ' $1')}</span>: {messages.join(', ')}
                              </li>
                            ))}
                          </ul>
                        )}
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
              <button type="button" onClick={back} disabled={step === 0}
                className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground disabled:opacity-30 disabled:pointer-events-none transition-colors">
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>

              {step < 2 ? (
                <button type="button" onClick={next} disabled={loading}
                  className="inline-flex items-center gap-2 bg-primary text-primary-foreground font-bold px-6 py-2.5 rounded-full teal-glow hover:opacity-90 transition-all text-sm disabled:opacity-60 disabled:cursor-not-allowed">
                  <>Continue <ArrowRight className="w-4 h-4" /></>
                </button>
              ) : (
                <button type="submit" disabled={loading}
                  className="inline-flex items-center gap-2 bg-primary text-primary-foreground font-bold px-6 py-2.5 rounded-full teal-glow hover:opacity-90 transition-all text-sm disabled:opacity-50 disabled:cursor-not-allowed">
                  {loading ? "Submitting…" : (
                    isAuthenticated 
                      ? <> Book My Intro — GH₵47 <CheckCircle2 className="w-4 h-4" /> </>
                      : <> Continue to Signup <ArrowRight className="w-4 h-4" /> </>
                  )}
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
