"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Music, ArrowLeft, Mail, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { requestPasswordReset } from "@/app/actions/auth";

export default function ForgotPasswordPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState<string | null>(null);
  const [sent, setSent]       = useState(false);
  const [email, setEmail]     = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const result   = await requestPasswordReset(formData);

    setLoading(false);
    if (result?.error) {
      setError(result.error);
    } else {
      setSent(true);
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
          {sent ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center"
            >
              <div className="w-14 h-14 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center mx-auto mb-5">
                <CheckCircle2 className="w-7 h-7 text-primary" />
              </div>
              <h1 className="font-heading font-bold text-2xl text-foreground mb-2">Check your inbox</h1>
              <p className="text-sm text-muted-foreground mb-1">
                If an account exists for <span className="text-foreground font-medium">{email}</span>, we sent a password reset link.
              </p>
              <p className="text-xs text-muted-foreground mt-3 mb-6">
                Didn&apos;t receive it? Check your spam folder or wait a minute and try again.
              </p>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 text-sm text-primary font-medium hover:underline underline-offset-4"
              >
                <ArrowLeft className="w-4 h-4" /> Back to sign in
              </Link>
            </motion.div>
          ) : (
            <>
              <div className="w-12 h-12 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center mb-5">
                <Mail className="w-6 h-6 text-primary" />
              </div>
              <h1 className="font-heading font-bold text-2xl text-foreground mb-1">Reset your password</h1>
              <p className="text-sm text-muted-foreground mb-6">
                Enter the email address linked to your account and we&apos;ll send you a reset link.
              </p>

              {error && (
                <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-sm text-red-400 mb-5">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                    Email address
                  </label>
                  <input
                    name="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="jane@example.com"
                    className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/30 transition-colors"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-primary text-primary-foreground font-bold py-3 rounded-full teal-glow hover:opacity-90 transition-all text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? "Sending…" : "Send reset link"}
                </button>
              </form>
            </>
          )}
        </div>

        {!sent && (
          <p className="text-center text-sm text-muted-foreground mt-6">
            <Link href="/login" className="inline-flex items-center gap-1 hover:text-primary transition-colors">
              <ArrowLeft className="w-3.5 h-3.5" /> Back to sign in
            </Link>
          </p>
        )}
      </motion.div>
    </div>
  );
}
