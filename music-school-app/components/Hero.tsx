"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, CheckCircle2, Music2 } from "lucide-react";

const avatars: { src: string; alt: string; zoom?: string }[] = [
  { src: "/ceo1-img1.jpeg", alt: "Dr. Elisha Opoku Adams" },
  { src: "/bass-instructor.jpeg", alt: "Benjamin Camara-Williams", zoom: "scale-[1.9] origin-[47%_12%]" },
  { src: "/guitar-instructor.jpeg", alt: "Moses Jonathan" },
  { src: "/voice-img.jpeg", alt: "Savior Tunyo" },
];

const ease = [0.22, 1, 0.36, 1] as const;

function CircleBadge() {
  const text = "GNOSIS · FUNDAMENTAL · MUSIC · ACADEMY · ";
  return (
    <div className="relative h-28 w-28 sm:h-32 sm:w-32">
      <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full animate-[spin_18s_linear_infinite] motion-reduce:animate-none">
        <defs>
          <path id="hero-circle" d="M60 60 m -46 0 a 46 46 0 1 1 92 0 a 46 46 0 1 1 -92 0" />
        </defs>
        <text fontSize="9" letterSpacing="1.5" fill="currentColor" fontWeight="600">
          <textPath href="#hero-circle">{text}</textPath>
        </text>
      </svg>
      <div className="absolute inset-[26%] flex items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg">
        <Music2 className="h-6 w-6" />
      </div>
    </div>
  );
}

function Equalizer() {
  return (
    <div className="flex h-5 items-end gap-[3px]" aria-hidden>
      {[0.9, 0.5, 1, 0.65, 0.8].map((h, i) => (
        <span
          key={i}
          className="w-[3px] origin-bottom rounded-full bg-primary animate-[eq_1s_ease-in-out_infinite] motion-reduce:animate-none"
          style={{ height: `${h * 100}%`, animationDelay: `${i * 0.13}s` }}
        />
      ))}
    </div>
  );
}

export default function Hero({ instructorCount }: { instructorCount: number }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const mainY = useTransform(scrollYProgress, [0, 1], [0, 90]);
  const sideY = useTransform(scrollYProgress, [0, 1], [0, -70]);
  const chipY = useTransform(scrollYProgress, [0, 1], [0, -140]);
  const badgeRotate = useTransform(scrollYProgress, [0, 1], [0, 160]);
  const copyY = useTransform(scrollYProgress, [0, 1], [0, 60]);
  const copyOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  const p = (v: object) => (reduce ? undefined : v);

  return (
    <section ref={ref} className="relative isolate flex min-h-[100svh] items-center overflow-hidden pt-28 pb-16 lg:pt-28 lg:pb-20">
      {/* backdrop: warm + teal light pools over a faint grid */}
      <div aria-hidden className="absolute inset-0 -z-10">
        <div className="absolute -top-40 -left-40 h-[620px] w-[620px] rounded-full bg-primary/20 blur-[120px] dark:bg-primary/15" />
        <div className="absolute -right-32 bottom-[-10%] h-[560px] w-[560px] rounded-full bg-[oklch(0.84_0.13_75/0.35)] blur-[120px] dark:bg-[oklch(0.6_0.12_60/0.18)]" />
        <div
          className="absolute inset-0 opacity-[0.5] dark:opacity-[0.35]"
          style={{
            backgroundImage:
              "linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)",
            backgroundSize: "56px 56px",
            maskImage: "radial-gradient(ellipse 70% 60% at 50% 40%, black 30%, transparent 80%)",
            WebkitMaskImage: "radial-gradient(ellipse 70% 60% at 50% 40%, black 30%, transparent 80%)",
          }}
        />
      </div>

      <div className="mx-auto grid w-full max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:px-8">
        {/* ── copy ── */}
        <motion.div style={p({ y: copyY, opacity: copyOpacity })}>
          <motion.span
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease }}
            className="mb-7 inline-flex items-center gap-2 rounded-full border border-primary/25 bg-card/70 px-4 py-2 text-xs font-semibold uppercase tracking-widest text-primary shadow-sm backdrop-blur"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60 motion-reduce:animate-none" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
            </span>
            Enrolling now · Ages 6 and above
          </motion.span>

          <h1 className="mb-6 font-heading text-[2.75rem] font-black leading-[1.02] tracking-tight text-foreground sm:text-6xl lg:text-7xl xl:text-[5.25rem]">
            {["Learn music", "from"].map((line, i) => (
              <span key={line} className="block overflow-hidden pb-1">
                <motion.span
                  className="inline-block"
                  initial={{ y: "105%" }}
                  animate={{ y: 0 }}
                  transition={{ duration: 0.8, delay: 0.1 + i * 0.1, ease }}
                >
                  {line}
                </motion.span>
              </span>
            ))}
            <span className="block overflow-hidden pb-3">
              <motion.span
                className="relative inline-block"
                initial={{ y: "105%" }}
                animate={{ y: 0 }}
                transition={{ duration: 0.8, delay: 0.3, ease }}
              >
                <em className="gradient-text pr-2 font-heading italic">world-class</em>
                <svg viewBox="0 0 300 20" className="absolute -bottom-2 left-0 h-3 w-full overflow-visible sm:h-4" aria-hidden>
                  <motion.path
                    d="M3 14 C 60 4, 120 4, 170 10 S 260 16, 297 6"
                    fill="none"
                    stroke="var(--primary)"
                    strokeWidth="4"
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.9, delay: 1, ease }}
                  />
                </svg>
              </motion.span>
            </span>
            <span className="block overflow-hidden pb-1">
              <motion.span
                className="inline-block"
                initial={{ y: "105%" }}
                animate={{ y: 0 }}
                transition={{ duration: 0.8, delay: 0.4, ease }}
              >
                instructors.
              </motion.span>
            </span>
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.55, ease }}
            className="mb-9 max-w-xl text-lg leading-relaxed text-muted-foreground"
          >
            Private lessons, group workshops and live performances for kids, teens and adults in Teshie, Accra.
            Start your musical journey with a single intro lesson.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.65, ease }}
            className="flex flex-col gap-3 sm:flex-row"
          >
            <Link
              href="/registration"
              className="group inline-flex items-center justify-center gap-2 rounded-full bg-primary px-7 py-4 text-base font-bold text-primary-foreground teal-glow transition-all hover:opacity-90"
            >
              Enrol now · from GH₵450/mo
              <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              href="/#instruments"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-border bg-card/60 px-7 py-4 text-base font-semibold text-foreground backdrop-blur transition-all hover:border-primary/50 hover:text-primary"
            >
              Explore programs
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.85 }}
            className="mt-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-6"
          >
            <div className="flex items-center gap-3">
              <div className="flex -space-x-3">
                {avatars.map((a) => (
                  <div key={a.src} className="relative h-11 w-11 overflow-hidden rounded-full border-2 border-background shadow-md">
                    <Image quality={90} src={a.src} alt={a.alt} fill sizes={a.zoom ? "192px" : "96px"} className={`object-cover object-top ${a.zoom ?? ""}`} />
                  </div>
                ))}
              </div>
              <div className="text-sm leading-tight whitespace-nowrap">
                <p className="font-semibold text-foreground">{instructorCount} performing instructors</p>
                <p className="text-muted-foreground">50+ students learning now</p>
              </div>
            </div>
            <div className="hidden h-10 w-px bg-border sm:block" />
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
              {["No experience needed", "Ages 6 and up", "Cancel anytime"].map((t) => (
                <li key={t} className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-primary" /> {t}
                </li>
              ))}
            </ul>
          </motion.div>
        </motion.div>

        {/* ── photo collage ── */}
        <div className="relative mx-auto h-[440px] w-full max-w-[560px] sm:h-[560px] lg:h-[620px]">
          <motion.div style={p({ y: mainY })} className="absolute top-0 right-0 h-[80%] w-[84%]">
            <motion.div
              initial={{ clipPath: "inset(100% 0% 0% 0% round 2rem)" }}
              animate={{ clipPath: "inset(0% 0% 0% 0% round 2rem)" }}
              transition={{ duration: 1.1, delay: 0.2, ease }}
              className="relative h-full w-full overflow-hidden rounded-[2rem] shadow-2xl ring-1 ring-border"
            >
              <Image
                quality={90}
                src="/hero-bg.jpeg"
                alt="Gnosis students playing bass and keyboard at the Carol Service"
                fill
                priority
                sizes="(max-width: 1024px) 90vw, 45vw"
                className="object-cover"
                style={{ objectPosition: "58% 40%" }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
              <p className="absolute bottom-5 left-6 text-sm font-semibold text-white/90">Carol Service · Teshie studio</p>
            </motion.div>
          </motion.div>

          <motion.div style={p({ y: sideY })} className="absolute bottom-0 left-0 w-[56%]">
            <motion.div
              initial={{ clipPath: "inset(0% 100% 0% 0% round 1.5rem)" }}
              animate={{ clipPath: "inset(0% 0% 0% 0% round 1.5rem)" }}
              transition={{ duration: 1, delay: 0.55, ease }}
              className="relative aspect-[4/3] overflow-hidden rounded-[1.5rem] border-[6px] border-background shadow-2xl"
            >
              <Image
                quality={90}
                src="/instrument-afterschool.jpeg"
                alt="Gnosis children's choir performing at Children in Worship"
                fill
                priority
                sizes="(max-width: 1024px) 50vw, 25vw"
                className="object-cover"
                style={{ objectPosition: "50% 35%" }}
              />
            </motion.div>
          </motion.div>

          {/* floating chips */}
          <motion.div
            style={p({ y: chipY })}
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 1.1, ease }}
            className="absolute top-[8%] left-0 rounded-2xl border border-border bg-card/85 px-4 py-3 shadow-xl backdrop-blur-md sm:left-[-4%]"
          >
            <p className="font-heading text-2xl font-bold leading-none text-foreground">15+ yrs</p>
            <p className="text-xs text-muted-foreground">performing &amp; teaching</p>
          </motion.div>

          <motion.div
            style={p({ y: chipY })}
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 1.25, ease }}
            className="absolute right-[4%] bottom-[12%] flex items-center gap-3 rounded-2xl border border-border bg-card/85 px-4 py-3 shadow-xl backdrop-blur-md"
          >
            <Equalizer />
            <div className="leading-tight">
              <p className="text-sm font-semibold text-foreground">6 instruments</p>
              <p className="text-xs text-muted-foreground">Piano · Guitar · Bass · Drums · Sax · Voice</p>
            </div>
          </motion.div>

          <motion.div
            style={p({ rotate: badgeRotate })}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.9, ease }}
            className="absolute -top-8 right-[-4%] hidden text-foreground/80 sm:block"
          >
            <div className="rounded-full bg-background/80 p-1 shadow-lg backdrop-blur">
              <CircleBadge />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
