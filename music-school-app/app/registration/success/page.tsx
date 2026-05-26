"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { CheckCircle, Home, Mail, LayoutDashboard } from "lucide-react";
import Link from "next/link";
import SectionWrapper from "@/components/SectionWrapper";
import { createClient } from "@/lib/supabase/client";

export default function SuccessPage() {
  const [mounted, setMounted] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    setMounted(true);
    const checkUser = async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      setIsLoggedIn(!!user);
    };
    checkUser();
  }, []);

  if (!mounted) return null;

  return (
    <SectionWrapper className="min-h-screen flex items-center justify-center py-20">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6 }}
        className="max-w-2xl w-full text-center"
      >
        {/* Success Icon */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
          className="flex justify-center mb-8"
        >
          <div className="relative w-24 h-24">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              className="absolute inset-0 rounded-full border-2 border-primary/20 border-t-primary"
            />
            <div className="absolute inset-0 flex items-center justify-center">
              <CheckCircle className="w-16 h-16 text-primary" />
            </div>
          </div>
        </motion.div>

        {/* Heading */}
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="text-4xl md:text-5xl font-heading font-bold text-foreground mb-4"
        >
          {isLoggedIn ? "Enrollment Received!" : "Enrollment Submitted!"}
        </motion.h1>

        {/* Subheading */}
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="text-xl text-muted-foreground mb-12"
        >
          {isLoggedIn 
            ? "We've received your new enrollment details."
            : "Thank you for your interest in Gnosis Music Academy"}
        </motion.p>

        {/* Email Confirmation Alert - Only show for new users */}
        {!isLoggedIn && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45 }}
            className="mb-12 p-6 bg-amber-50 border-2 border-amber-200 rounded-lg"
          >
            <div className="flex items-start gap-4">
              <Mail className="w-6 h-6 text-amber-600 flex-shrink-0 mt-0.5" />
              <div className="text-left">
                <p className="font-semibold text-amber-900 text-lg">Check Your Email</p>
                <p className="text-sm text-amber-800 mt-2">
                  We've sent a confirmation email to the address you provided. <strong>You must confirm your email before you can log in.</strong>
                </p>
                <p className="text-xs text-amber-700 mt-2">
                  Check your inbox and spam folder. If you don't receive it within a few minutes, contact us at adamselisha2015@yahoo.com
                </p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Info Cards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-surface-2 border border-border rounded-lg p-8 mb-12"
        >
          <h2 className="text-2xl font-heading font-semibold text-foreground mb-6">
            What Happens Next?
          </h2>

          <div className="space-y-4 text-left">
            <div className="flex gap-4">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold">
                1
              </div>
              <div>
                <h3 className="font-semibold text-foreground">We Review Your Application</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Our team will review your enrollment details within 48 hours.
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold">
                2
              </div>
              <div>
                <h3 className="font-semibold text-foreground">We Contact You</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  We'll call or email to confirm your enrollment and schedule your intro lesson.
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold">
                3
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Intro Lesson</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Your intro lesson will help us understand your goals and tailor your lessons.
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold">
                4
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Start Learning</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Once confirmed, you'll begin your musical journey with us!
                </p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Contact Info - moved below */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.65 }}
          className="mb-12 p-6 bg-blue-50 rounded-lg border border-blue-200"
        >
          <p className="font-semibold text-blue-900 mb-2">Questions?</p>
          <p className="text-sm text-blue-800">
            Contact us at <a href="tel:+233265410878" className="font-medium hover:underline">026 541 0878</a> or{" "}
            <a href="mailto:adamselisha2015@yahoo.com" className="font-medium hover:underline">adamselisha2015@yahoo.com</a>
          </p>
        </motion.div>

        {/* Action Buttons - removed duplicate */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="flex flex-col sm:flex-row gap-4 justify-center"
        >
          {isLoggedIn ? (
            <Link
              href="/portal"
              className="inline-flex items-center justify-center gap-2 px-8 py-3 bg-[#063124] text-white rounded-lg font-semibold hover:opacity-90 transition-all shadow-lg shadow-emerald-900/10"
            >
              <LayoutDashboard className="w-5 h-5" />
              Go to Your Portal
            </Link>
          ) : (
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 px-8 py-3 bg-primary text-primary-foreground rounded-lg font-semibold hover:bg-primary/90 transition-colors"
            >
              <Home className="w-5 h-5" />
              Back to Home
            </Link>
          )}

          <Link
            href="/contact"
            className="inline-flex items-center justify-center gap-2 px-8 py-3 bg-surface-2 text-foreground border border-border rounded-lg font-semibold hover:bg-surface-3 transition-colors"
          >
            <Mail className="w-5 h-5" />
            Contact Us
          </Link>
        </motion.div>

        {/* Footer Note */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="text-xs text-muted-foreground mt-12"
        >
          Questions? Contact us at{" "}
          <a
            href="tel:+233265410878"
            className="text-primary hover:underline"
          >
            026 541 0878
          </a>{" "}
          or{" "}
          <a
            href="mailto:adamselisha2015@yahoo.com"
            className="text-primary hover:underline"
          >
            adamselisha2015@yahoo.com
          </a>
        </motion.p>
      </motion.div>
    </SectionWrapper>
  );
}
