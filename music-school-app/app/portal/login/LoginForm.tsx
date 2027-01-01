"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Mail, KeyRound, Loader2 } from "lucide-react";
import { createBrowserSupabase } from "@/lib/portal/supabase-browser";
import { inputClass, labelClass, pressClass } from "@/components/forms/ui";

export default function LoginForm({ next, linkError, paused }: { next: string; linkError: boolean; paused: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(paused ? "This login is paused. Please contact the school." : linkError ? "That sign-in link has expired or was already used. Request a new one below." : "");

  async function sendLink(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const supabase = createBrowserSupabase();
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        shouldCreateUser: false,
        emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });
    setBusy(false);
    if (error) {
      setError(
        /signups? not allowed|not found|otp_disabled/i.test(error.message)
          ? "We couldn't find an account with that email. Please contact the school to be added."
          : /rate limit|too many|security purposes/i.test(error.message)
          ? "Too many sign-in emails were sent just now. Please wait a few minutes and try again."
          : error.message
      );
      return;
    }
    setSent(true);
  }

  async function verifyCode(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const supabase = createBrowserSupabase();
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: "email" });
    setBusy(false);
    if (error) {
      setError("That code didn't work. Check it, or request a new email.");
      return;
    }
    router.replace(next);
    router.refresh();
  }

  return (
    <div className="w-full max-w-md justify-self-end rounded-3xl border border-border bg-background/90 p-7 sm:p-9">
      <h2 className="text-3xl font-semibold tracking-tight">{sent ? "Check your email" : "Sign in"}</h2>

      {!sent ? (
        <form onSubmit={sendLink} className="mt-6 space-y-4">
          <p className="text-sm text-muted-foreground">
            Enter the email the school has on file. We&apos;ll email you a sign-in link, so there&apos;s no password to remember.
          </p>
          <label className="block"><span className={labelClass}>Email</span>
            <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} placeholder="you@example.com" />
          </label>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <button type="submit" disabled={busy} className={`${pressClass} w-full`}>
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
            Email me a sign-in link
          </button>
        </form>
      ) : (
        <form onSubmit={verifyCode} className="mt-6 space-y-4">
          <p className="text-sm text-muted-foreground">
            Check <span className="font-semibold text-foreground">{email}</span> and tap the link. If the email shows a code instead, type it here.
          </p>
          <label className="block"><span className={labelClass}>Code from the email</span>
            <input inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} className={`${inputClass} tracking-[0.4em] text-center text-lg`} placeholder="123456" />
          </label>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <button type="submit" disabled={busy || code.trim().length < 6} className={`${pressClass} w-full`}>
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
            Sign in with code
          </button>
          <button type="button" onClick={() => { setSent(false); setCode(""); setError(""); }} className="w-full text-sm text-muted-foreground hover:text-foreground">
            Use a different email
          </button>
        </form>
      )}
    </div>
  );
}
