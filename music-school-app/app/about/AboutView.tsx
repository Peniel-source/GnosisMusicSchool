"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import PageStage from "@/components/story/PageStage";
import CallToPlay from "@/components/story/CallToPlay";
import SectionWrapper from "@/components/SectionWrapper";
import InstructorCard from "@/components/InstructorCard";
import type { Instructor } from "@/lib/instructors";


const whyUs = [
  { title: "Instructors Who Keep Learning", description: "Every instructor is an active performer and teacher who is still growing on the instrument they teach." },
  { title: "Small Class Sizes", description: "Capped enrollment ensures every student receives personalized attention and rapid progression." },
  { title: "Flexible Scheduling", description: "Lessons available mornings, evenings, and weekends to fit your family's busy lifestyle." },
  { title: "Performance Opportunities", description: "Our annual Children in Worship and Carol Service programs, plus workshops with experienced musicians, put students on stage." },
  { title: "Nurturing Environment", description: "We celebrate every win and support every challenge in a warm, judgment-free creative space." },
  { title: "Proven Curriculum", description: "Our structured method blends music theory, ear training, technique, and creativity for total musicianship." },
];

const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
function countWord(n: number) {
  return WORDS[n] ?? String(n);
}

export default function AboutView({ instructors }: { instructors: Instructor[] }) {
  return (
    <>
      <PageStage
        title="Music is not a hobby. It's a calling."
        lead="Everyone has music inside them, whatever their age, background or experience. Our mission is to bring it out."
        shape="Piano"
      />

      {/* Story */}
      <SectionWrapper variant="surface">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-14 items-center">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="headline text-foreground mb-6 text-balance">Raising Skilful Musicians with Integrity for the Next Generation</h2>
            <div className="space-y-4 text-muted-foreground leading-relaxed">
              <p>
                Gnosis Music School was founded by Dr. Elisha Opoku Adams in Teshie, Accra, with a clear mandate: to convert ordinary people&apos;s raw interest in music into actual skill — in an environment of discipline and hard work.
              </p>
              <p>
                We have trained many students for schools and churches across Ghana, presented students to locally organised reality shows, and host annual programs — Children in Worship (June) and Carol Service (December) — where students exhibit their skills before the community.
              </p>
              <p>
                Our name — Gnosis — means deep, experiential knowledge. It reflects our belief that music must be felt, not just learned. Every instructor we hire is themselves a performer and educator, ensuring that what students receive goes far beyond textbook teaching.
              </p>
            </div>
            <div className="flex gap-4 mt-8">
              <Link
                href="/registration"
                className="inline-flex items-center gap-2 bg-brass text-brass-foreground font-semibold px-6 py-3 rounded-full hover:bg-brass-light transition-colors"
              >
                Start Your Journey
              </Link>
              <Link
                href="/pricing"
                className="inline-flex items-center gap-2 border border-border text-foreground font-semibold px-6 py-3 rounded-full hover:border-primary/40 hover:text-primary transition-all"
              >
                View Pricing
              </Link>
            </div>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="relative h-80 md:h-[500px] rounded-2xl overflow-hidden border border-border"
          >
            <Image
              quality={90}
              src="/instrument-piano.jpeg"
              alt="Students practising keyboards and drums in the Gnosis classroom in Teshie"
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover"
            />
          </motion.div>
        </div>
      </SectionWrapper>

      {/* ── Founder ── */}
      <section id="founder" data-stage className="stage overflow-hidden">
        <div className="mx-auto grid max-w-7xl lg:grid-cols-[1fr_1.1fr]">
          <div className="relative h-[70svh] min-h-[26rem] lg:h-auto">
            <Image
              quality={90}
              src="/ceo-img.jpeg"
              alt="Dr. Elisha Opoku Adams, founder of Gnosis"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover object-top"
            />
          </div>
          <div className="px-4 py-16 sm:px-6 lg:px-16 lg:py-28">
            <h2 className="headline text-foreground">Dr. Elisha Opoku Adams</h2>
            <p className="mt-3 text-lg text-primary">Founder, CEO and principal instructor</p>
            <div className="mt-8 max-w-[58ch] space-y-4 leading-relaxed text-foreground/80">
              <p>
                Dr. Elisha brings over 15 years of performing and teaching to every lesson. He holds an ABRSM Grade 5 certificate from the Associated Board of the Royal Schools of Music, and combines that technical rigour with a deeply personal, faith-grounded approach to music education.
              </p>
              <p>
                Specialising in piano and foundational music theory, he founded Gnosis with one mission: to raise a generation of musicians who don&apos;t just play notes, but feel and understand the music they create. What started as a small studio in Teshie now trains students for schools and churches across Ghana.
              </p>
              <p>
                He personally oversees every curriculum at Gnosis, so each student, whether a curious six-year-old or a returning adult, is taught in a way that is structured, joyful and transformative.
              </p>
            </div>
            <blockquote className="mt-10 border-t border-border pt-8 text-2xl leading-snug font-medium text-balance text-foreground">
              &ldquo;Raising Godly musicians for the next generation.&rdquo;
            </blockquote>
          </div>
        </div>
      </section>

      {/* Instructors */}
      <SectionWrapper variant="default" id="instructors">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-14"
        >
          <h2 className="headline text-foreground mb-4 text-balance">Meet Your Instructors</h2>
          <p className="text-muted-foreground max-w-xl mx-auto">
            {countWord(instructors.length)} dedicated musicians — all active performers and educators — with deep expertise and a genuine passion for bringing out the best in every student.
          </p>
        </motion.div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {instructors.map((instructor, i) => (
            <InstructorCard
              key={instructor.slug}
              slug={instructor.slug}
              name={instructor.name}
              role={instructor.role}
              instrument={instructor.instrument}
              bio={instructor.bio}
              image={instructor.cardImage}
              index={i}
            />
          ))}
        </div>
      </SectionWrapper>

      {/* Why Choose Us */}
      <SectionWrapper variant="surface">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-14"
        >
          <h2 className="headline text-foreground mb-4 text-balance">Why Gnosis?</h2>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Six reasons families choose us — and keep coming back.
          </p>
        </motion.div>
        <dl className="grid gap-x-16 md:grid-cols-2">
          {whyUs.map((item) => (
            <div key={item.title} className="border-t border-border py-8">
              <dt className="font-heading text-2xl font-semibold tracking-tight text-foreground">{item.title}</dt>
              <dd className="mt-3 max-w-[52ch] leading-relaxed text-muted-foreground">{item.description}</dd>
            </div>
          ))}
        </dl>
      </SectionWrapper>

      <CallToPlay title="Start with one lesson" text="Tell us what you want to play and we'll find the instructor and the time." />
    </>
  );
}
