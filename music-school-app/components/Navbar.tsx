"use client";

import { useState, useEffect, type SVGProps } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/lib/hooks/use-auth";
import { signOut } from "@/app/actions/auth";

const navLinks = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Pricing", href: "/pricing" },
  { label: "Events", href: "/#events" },
  { label: "Blog", href: "/#blog" },
  { label: "Contact", href: "/contact" },
];

function Menu(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  );
}

function X(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M18 6 6 18M6 6 18 18" />
    </svg>
  );
}

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, loading } = useAuth();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        menuOpen
          ? "bg-background border-b border-border"
          : scrolled
          ? "bg-background/90 backdrop-blur-md border-b border-border shadow-lg"
          : "bg-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 lg:h-20">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <div className="w-10 h-10 rounded-full overflow-hidden shrink-0">
              <Image
                src="/favicon.ico"
                alt="Gnosis Music School"
                width={40}
                height={40}
                className="object-cover w-full h-full"
                priority
              />
            </div>
            <div className="hidden sm:block">
              <p className="font-heading font-bold text-base leading-tight text-foreground">
                GNOSIS
              </p>
              <p className="text-[10px] tracking-widest text-primary uppercase leading-none font-semibold">
                Music Academy
              </p>
            </div>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden lg:flex items-center gap-8">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-foreground/70 hover:text-primary transition-colors duration-200"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* CTA + theme toggle + hamburger */}
          <div className="flex items-center gap-3">
            {!loading && (
              user ? (
                <div className="hidden sm:flex items-center gap-3">
                  <Link
                    href="/portal"
                    className="inline-flex items-center gap-2 bg-primary text-primary-foreground font-semibold text-sm px-5 py-2.5 rounded-full hover:bg-teal-light transition-colors duration-200 teal-glow"
                  >
                    Go to Portal
                  </Link>
                  <button
                    onClick={() => signOut()}
                    className="text-sm font-medium text-foreground/70 hover:text-foreground transition-colors px-4 py-2"
                  >
                    Log Out
                  </button>
                </div>
              ) : (
                <div className="hidden sm:flex items-center gap-2">
                  <Link
                    href="/login"
                    className="text-sm font-medium text-foreground/70 hover:text-primary transition-colors px-4 py-2"
                  >
                    Log In
                  </Link>
                  <Link
                    href="/registration"
                    className="inline-flex items-center gap-2 bg-primary text-primary-foreground font-semibold text-sm px-5 py-2.5 rounded-full hover:bg-teal-light transition-colors duration-200 teal-glow"
                  >
                    Book Intro — GH₵47
                  </Link>
                </div>
              )
            )}
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="lg:hidden p-2 rounded-md text-foreground/70 hover:text-foreground hover:bg-surface-2"
              aria-label="Toggle menu"
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile drawer */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, x: "100%" }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: "100%" }}
            transition={{ type: "tween", duration: 0.25 }}
            className="lg:hidden fixed inset-0 top-16 z-40 bg-background"
          >
            <nav className="flex flex-col p-6 gap-2">
              {navLinks.map((link, i) => (
                <motion.div
                  key={link.href}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.06 }}
                >
                  <Link
                    href={link.href}
                    onClick={() => setMenuOpen(false)}
                    className="block py-3 px-4 text-lg font-medium text-foreground/80 hover:text-primary hover:bg-surface-2 rounded-lg transition-colors"
                  >
                    {link.label}
                  </Link>
                </motion.div>
              ))}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: navLinks.length * 0.06 }}
                className="mt-4 space-y-3"
              >
                {!loading && (
                  user ? (
                    <>
                      <Link
                        href="/portal"
                        onClick={() => setMenuOpen(false)}
                        className="block w-full text-center bg-primary text-primary-foreground font-semibold py-3 rounded-full teal-glow"
                      >
                        Go to Portal
                      </Link>
                      <button
                        onClick={() => {
                          setMenuOpen(false);
                          signOut();
                        }}
                        className="block w-full text-center border border-foreground/20 text-foreground font-semibold py-3 rounded-full hover:border-red-500 hover:text-red-500 transition-colors"
                      >
                        Log Out
                      </button>
                    </>
                  ) : (
                    <>
                      <Link
                        href="/login"
                        onClick={() => setMenuOpen(false)}
                        className="block w-full text-center border border-foreground/20 text-foreground font-semibold py-3 rounded-full hover:border-primary hover:text-primary transition-colors"
                      >
                        Log In
                      </Link>
                      <Link
                        href="/registration"
                        onClick={() => setMenuOpen(false)}
                        className="block w-full text-center bg-primary text-primary-foreground font-semibold py-3 rounded-full teal-glow"
                      >
                        Book Intro Lesson — GH₵47
                      </Link>
                    </>
                  )
                )}
              </motion.div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
