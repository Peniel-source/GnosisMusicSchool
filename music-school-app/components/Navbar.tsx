"use client";

import { Fee } from "@/components/SchoolSettings";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { playNote } from "@/lib/sound";
import ThemeToggle from "./ThemeToggle";

const navLinks = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Pricing", href: "/pricing" },
  { label: "Events", href: "/events" },
  { label: "Studio", href: "/studio" },
  { label: "Gallery", href: "/gallery" },
  { label: "Blog", href: "/#blog" },
  { label: "Contact", href: "/contact" },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [onStage, setOnStage] = useState(false);
  const pathname = usePathname();

  // Over a dark .stage section the bar uses the stage colours too.
  useEffect(() => {
    const under = new Set<Element>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) under.add(e.target);
          else under.delete(e.target);
        }
        setOnStage(under.size > 0);
      },
      { rootMargin: "-32px 0px -94% 0px" }
    );
    document.querySelectorAll("[data-stage]").forEach((el) => observer.observe(el));
    return () => {
      observer.disconnect();
      setOnStage(false);
    };
  }, [pathname]);

  const [away, setAway] = useState(false);
  const header = useRef<HTMLElement>(null);
  const string = useRef<SVGPathElement>(null);
  const pluck = useRef<(x?: number) => void>(() => {});

  // Scrolling down tucks the bar away and leaves one string along the top edge.
  // Scrolling back up, touching the string or tabbing into the bar returns it.
  useEffect(() => {
    let last = window.scrollY, turn = last, hidden = false, raf = 0;
    const hide = (on: boolean) => {
      if (on === hidden) return;
      hidden = on;
      setAway(on);
    };
    const bend = (x: number, depth: number) => string.current?.setAttribute("d", `M0 1Q${x.toFixed(1)} ${(1 + depth * 2).toFixed(2)} 100 1`);

    pluck.current = (x = 50) => {
      hide(false);
      turn = window.scrollY;
      playNote(64);
      cancelAnimationFrame(raf);
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return bend(50, 0);
      const from = performance.now();
      const ring = (now: number) => {
        const t = (now - from) / 1000;
        const depth = Math.max(0, 11 * Math.exp(-t * 4.5) * Math.cos(t * 48) + 11 * Math.exp(-t * 4.5) * 0.6);
        bend(x, t < 1.2 ? depth : 0);
        if (t < 1.2) raf = requestAnimationFrame(ring);
      };
      raf = requestAnimationFrame(ring);
    };

    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 20);
      // Measured from the last change of direction, so a small wobble does nothing.
      if ((y > last) !== (last > turn)) turn = last;
      last = y;
      if (y < 120) hide(false);
      else if (y - turn > 12 && !header.current?.matches(":hover, :has(:focus-visible)")) hide(true);
      else if (turn - y > 60) hide(false);
    };
    const onMove = (e: PointerEvent) => {
      if (!hidden || e.pointerType !== "mouse") return;
      const x = (e.clientX / window.innerWidth) * 100;
      if (e.clientY <= 14) pluck.current(x);
      else bend(x, Math.max(0, 1 - e.clientY / 90) * 11); // leans towards the pointer
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <header
      ref={header}
      onFocusCapture={() => away && pluck.current()}
      className={`fixed top-0 left-0 right-0 z-50 transition-[background-color,border-color,translate] duration-300 ease-out motion-reduce:transition-none ${
        away && !menuOpen ? "-translate-y-full" : ""
      } ${onStage ? "stage" : ""} ${
        menuOpen
          ? "bg-background! border-b border-border"
          : scrolled
          ? "bg-background/95!"
          : "bg-transparent!"
      }`}
    >
      {/* The string: the bar's lower edge, and all that stays on screen when it is away */}
      <div className={`pointer-events-none absolute inset-x-0 top-full hidden transition-opacity duration-300 lg:block ${scrolled ? "" : "opacity-0"}`}>
        <svg aria-hidden viewBox="0 0 100 26" preserveAspectRatio="none" className="h-6.5 w-full">
          <path ref={string} d="M0 1Q50 1 100 1" fill="none" stroke="var(--brass)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        </svg>
        <button
          type="button"
          tabIndex={-1}
          aria-hidden={!away}
          aria-label="Show the menu bar"
          onClick={() => pluck.current()}
          className={`absolute top-0 left-1/2 -ml-3.5 origin-top transition-transform duration-300 motion-reduce:transition-none ${away ? "pointer-events-auto" : "scale-y-0"}`}
        >
          {/* A guitar pick */}
          <svg viewBox="0 0 28 28" className="h-7 w-7"><path d="M3 1h22c2 0 2.6 2 2 4-2 8-6 15-11 21-1 1.200-3 1.200-4 0C7 20 3 13 1 5 .4 3 1 1 3 1Z" fill="var(--brass)" /></svg>
        </button>
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 lg:h-20">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <div className="w-10 h-10 rounded-full overflow-hidden shrink-0">
              <Image
                quality={90}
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
            <ThemeToggle />
            <Link
              href="/book"
              className="hidden sm:inline-flex items-center gap-2 bg-brass text-brass-foreground font-semibold text-sm px-5 py-2.5 rounded-full hover:bg-brass-light transition-colors duration-200"
            >
              Book Intro, <Fee of="intro" />
            </Link>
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
                className="mt-4"
              >
                <Link
                  href="/book"
                  onClick={() => setMenuOpen(false)}
                  className="block w-full text-center bg-brass text-brass-foreground font-semibold py-3 rounded-full"
                >
                  Book intro lesson, <Fee of="intro" />
                </Link>
              </motion.div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
