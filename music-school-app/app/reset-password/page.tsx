"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { Music, KeyRound, CheckCircle2, AlertCircle } from "lucide-react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { updatePassword } from "@/app/actions/auth";

export default function ResetPasswordPage() {
  const router       = useRouter();
  const searchParams = useSearchParams();

  const [status, setStatus]   = useState<"exchanging" | "ready" | "error" | "done">("exchanging");
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState<string | null>(null);

  // Exchange the one-time PKCE code from the URL for a live session
  useEffect(() => {
    const code = searchParams.get("code");
    if (!code) {
      setStatus("error");
      setError("Invalid or missing reset link. Please request a new one.");
      return;
    }

    const supabase = createClient();
    supabase.auth.exchangeCodeForSession(code).then(({ error }) => {
      if (error) {
        console.error("exchangeCodeForSession error:", error);
        setStatus("error");
        setError("This reset link has expired or already been used. Please request a new one.");
      } else {
        setStatus("ready");
      }
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const result   = await updatePassword(formData);

    setLoading(false);
    if (result?.error) {
      setError(result.error);
    } else {
      setStatus("done");
      setTimeout(() => router.push("/login"), 2500);
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-md"
      >
        {/* Logo */}
        <div className="flex items-center justify-center gap-2 mb-8">
          <div className="w-10 h-10 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center">
            <Music className="w-5 h-5 text-primary" />
          </div>
          <span className="font-heading font-black text-xl text-foreground">Gnosis</span>
        </div>

        <div className="bg-surface border border-border rounded-2xl p-8">

          {/* Exchanging code — brief loading state */}
          {status === "exchanging" && (
            <div className="text-center py-6">
              <div className="w-12 h-12 rounded-full border-2 border-primary/30 border-t-primary animate-spin mx-auto mb-4" />
              <p className="text-sm text-muted-foreground">Verifying your reset link…</p>
            </div>
          )}

          {/* Invalid / expired link */}
          {status === "error" && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center">
              <div className="w-14 h-14 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center mx-auto mb-5">
                <AlertCircle className="w-7 h-7 text-red-500" />
              </div>
              <h1 className="font-heading font-bold text-2xl text-foreground mb-2">Link expired</h1>
              <p className="text-sm text-muted-foreground mb-6">{error}</p>
              <Link
                href="/forgot-password"
                className="inline-flex items-center gap-2 bg-primary text-primary-foreground font-bold px-6 py-2.5 rounded-full teal-glow hover:opacity-90 transition-all text-sm"
              >
                Request a new link
              </Link>
            </motion.div>
          )}

          {/* Password reset form */}
          {status === "ready" && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <div className="w-12 h-12 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center mb-5">
                <KeyRound className="w-6 h-6 text-primary" />
              </div>
              <h1 className="font-heading font-bold text-2xl text-foreground mb-1">Set new password</h1>
              <p className="text-sm text-muted-foreground mb-6">
                Choose a strong password for your account.
              </p>

              {error && (
                <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-sm text-red-400 mb-5">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                    New password
                  </label>
                  <input
                    name="password"
                    type="password"
                    required
                    minLength={6}
                    placeholder="At least 6 characters"
                    className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/30 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                    Confirm new password
                  </label>
                  <input
                    name="confirm"
                    type="password"
                    required
                    minLength={6}
                    placeholder="Repeat your password"
                    className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/30 transition-colors"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-primary text-primary-foreground font-bold py-3 rounded-full teal-glow hover:opacity-90 transition-all text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? "Updating…" : "Update password"}
                </button>
              </form>
            </motion.div>
          )}

          {/* Success */}
          {status === "done" && (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
              <div className="w-14 h-14 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center mx-auto mb-5 teal-glow">
                <CheckCircle2 className="w-7 h-7 text-primary" />
              </div>
              <h1 className="font-heading font-bold text-2xl text-foreground mb-2">Password updated!</h1>
              <p className="text-sm text-muted-foreground">
                Your password has been changed. Redirecting you to sign in…
              </p>
            </motion.div>
          )}

        </div>

        {status === "ready" && (
          <p className="text-center text-sm text-muted-foreground mt-6">
            Remembered your password?{" "}
            <Link href="/login" className="text-primary font-medium hover:underline">
              Sign in
            </Link>
          </p>
        )}
      </motion.div>
    </div>
  );
}
