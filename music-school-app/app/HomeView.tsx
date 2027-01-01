"use client";

import { CallLink, Fee } from "@/components/SchoolSettings";
import Link from "next/link";
import Image from "next/image";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import SectionWrapper from "@/components/SectionWrapper";
import HomeEvents from "@/components/HomeEvents";
import StageStory from "@/components/StageStory";
import AntigravityTextReveal from "@/components/AntigravityTextReveal";
import ScrollPiano from "@/components/ScrollPiano";
import Overture from "@/components/story/Overture";
import Programs from "@/components/story/Programs";
import { blogPosts } from "@/lib/blog";
import type { Instructor } from "@/lib/instructors";
import { testimonials } from "@/lib/testimonials";
import { cn } from "@/lib/utils";

const InstructorSlider = dynamic(() => import("@/components/InstructorSlider"), { ssr: false });
const VideoSlider = dynamic(() => import("@/components/VideoSlider"), { ssr: false });
const TestimonialSlider = dynamic(() => import("@/components/TestimonialSlider"), { ssr: false });

/* ── data ─────────────────────────────────────────────── */

const instruments = [
  { name: "Piano", description: "From classical foundations to modern improvisation. Lessons from beginner to advanced, with ABRSM exam preparation." },
  { name: "Lead Guitar", description: "Master lead guitar across gospel, highlife, afrobeats, jazz, blues, rock, pop and reggae." },
  { name: "Bass Guitar", description: "Groove-focused instruction covering rhythm, timing, and band dynamics, so you can do more than play by ear." },
  { name: "Drums", description: "Coordination, independence and pocket, from rudiments to full kit performance with experienced stage musicians." },
  { name: "Saxophone", description: "Breath control, tone development, and musical expression across a range of styles and repertoire." },
  { name: "Voicing", description: "Build confidence, range, and stage presence. Develop your natural voice with guidance from multiple dedicated coaches." },
];

const whyUs = [
  { title: "Instructors Who Keep Learning", description: "Every instructor is an active performer and teacher who is still growing on the instrument they teach." },
  { title: "Small Class Sizes", description: "Capped enrollment ensures every student receives personalized attention and rapid progression." },
  { title: "Flexible Scheduling", description: "Lessons available mornings, evenings, and weekends to fit your family's busy lifestyle." },
  { title: "Performance Opportunities", description: "Our annual Children in Worship and Carol Service programs, plus workshops with experienced musicians, put students on stage." },
  { title: "Nurturing Environment", description: "We celebrate every win and support every challenge in a warm, judgment-free creative space." },
  { title: "Proven Curriculum", description: "Our structured method blends music theory, ear training, technique, and creativity for total musicianship." },
];

const steps = [
  { title: "Register", desc: "Tell us who is learning, which instrument, and the days that suit you. It takes a few minutes." },
  { title: "Choose your schedule", desc: "Come once or twice a week: at our Teshie studio on weekends, at home on weekdays, or online any day." },
  { title: "Start learning", desc: "Join your class. Sessions last two hours, with instructors who perform themselves." },
];

const heading = "font-heading max-w-[18ch] text-[clamp(2.3rem,5.4vw,5rem)] leading-[1] font-semibold tracking-[-0.035em] text-balance text-foreground";

/* ── page ─────────────────────────────────────────────── */

export default function HomeView({ instructors }: { instructors: Instructor[] }) {
  return (
    <>
      {/* The show: strings, then the piano, then students on stage */}
      <Overture instruments={instruments} instructors={instructors} />
      <ScrollPiano />
      <StageStory />

      {/* A way into the playable studio and the gallery behind it */}
      <section data-stage className="stage relative isolate flex min-h-[min(92svh,54rem)] items-end overflow-hidden">
        <Image src="/studio-room.webp" alt="The Gnosis studio room, with a grand piano, saxophone, drum kit, guitars and an archway into the gallery" fill sizes="100vw" quality={75} className="-z-20 object-cover object-[46%_40%]" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-background via-background/35 to-background/10" />
        <div className="mx-auto w-full max-w-7xl px-4 pt-72 pb-16 sm:px-6 lg:px-8 lg:pb-20">
          <h2 className={heading}><AntigravityTextReveal text="Step inside and play something" /></h2>
          <p className="mt-5 max-w-[48ch] text-lg leading-relaxed text-foreground/85">
            Every instrument in this room makes a sound. When you&apos;re done, walk through the arch and see our students on stage.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/studio" className="rounded-full bg-brass px-8 py-3.5 text-lg font-semibold text-brass-foreground transition-colors hover:bg-brass-light">Enter the studio</Link>
            <Link href="/gallery" className="rounded-full border border-foreground/40 bg-background/50 px-8 py-3.5 text-lg font-semibold text-foreground transition-colors hover:border-foreground">See the gallery</Link>
          </div>
        </div>
      </section>

      {/* The lights come up: classes and how to join */}
      <Programs />

      {/* ── How it works: a real sequence, so it is numbered ── */}
      <section className="paper-2 bg-surface py-24 lg:py-36">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className={heading}><AntigravityTextReveal text="Three steps to your first lesson" /></h2>
          <ol className="mt-14 grid gap-10 md:grid-cols-3 lg:mt-20">
            {steps.map((item, i) => (
              <li key={item.title} className="border-t-2 border-primary pt-6">
                <p className="font-heading text-xl font-semibold text-foreground lg:text-2xl">{i + 1}. {item.title}</p>
                <p className="mt-3 max-w-[38ch] leading-relaxed text-muted-foreground">{item.desc}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── Instructors Slider ── */}
      <section className="paper bg-background py-24 lg:py-36">
        <div className="mx-auto mb-12 max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className={heading}><AntigravityTextReveal text="Learn from musicians who love to teach" /></h2>
        </div>
        <InstructorSlider instructors={instructors} />
      </section>

      {/* ── Why Gnosis ── */}
      <section data-stage className="stage py-24 lg:py-36">
        <div className="mx-auto grid max-w-7xl gap-14 px-4 sm:px-6 lg:grid-cols-[1fr_1.4fr] lg:gap-20 lg:px-8">
          <h2 className={cn(heading, "self-start lg:sticky lg:top-32")}><AntigravityTextReveal text="Why families choose Gnosis" /></h2>
          <dl className="divide-y divide-border">
            {whyUs.map((item) => (
              <div key={item.title} className="py-8 first:pt-0 last:pb-0">
                <dt className="font-heading text-2xl font-semibold tracking-tight text-foreground lg:text-3xl">{item.title}</dt>
                <dd className="mt-3 max-w-[56ch] leading-relaxed text-muted-foreground lg:text-lg">{item.description}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ── Events (data in lib/events.ts) ── */}
      <HomeEvents />

      {/* ── Video Slider ── */}
      <section className="paper-2 py-24 bg-surface border-y border-border">
        <VideoSlider />
      </section>

      {/* ── Testimonials ── */}
      {testimonials.length > 0 && (
        <section className="paper py-24 bg-background">
          <TestimonialSlider />
        </section>
      )}

      {/* ── Blog Preview ── */}
      <SectionWrapper variant="surface" id="blog">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-14"
        >
          <h2 className="headline text-foreground mb-4 text-balance">From Our Blog</h2>
          <p className="text-muted-foreground max-w-xl mx-auto">Practical tips, research, and stories from inside the Gnosis community.</p>
        </motion.div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {blogPosts.map((post, i) => (
            <motion.article
              key={post.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ delay: i * 0.1, duration: 0.5 }}
              className="group bg-background border border-border rounded-2xl overflow-hidden hover:border-primary/40 transition-all duration-300"
            >
              <Link href={`/blog/${post.slug}`} className="relative h-44 overflow-hidden block">
                <Image
                  quality={90}
                  src={post.image}
                  alt={post.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </Link>
              <div className="p-6">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-xs font-semibold text-primary bg-primary/10 border border-primary/20 px-2.5 py-1 rounded-full">{post.tag}</span>
                  <span className="text-xs text-muted-foreground">{post.date}</span>
                </div>
                <Link href={`/blog/${post.slug}`}>
                  <h3 className="font-heading font-bold text-lg text-foreground mb-2 group-hover:text-primary transition-colors leading-snug">{post.title}</h3>
                </Link>
                <p className="text-sm text-muted-foreground leading-relaxed mb-4">{post.excerpt}</p>
                <Link href={`/blog/${post.slug}`} className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:gap-2 transition-all">
                  Read More <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </motion.article>
          ))}
        </div>
      </SectionWrapper>

      {/* ── Last call ── */}
      <section data-stage className="stage py-28 text-center lg:py-44">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-heading text-[clamp(2.8rem,8vw,7.5rem)] leading-[0.95] font-semibold tracking-[-0.035em] text-balance text-foreground">
            <AntigravityTextReveal text="Come and play your first note" />
          </h2>
          <p className="mx-auto mt-7 max-w-[46ch] text-lg leading-relaxed text-muted-foreground">
            Once or twice a week, at our studio, at home or online. Fees start at <Fee of="once" /> a month.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Link href="/registration" className="rounded-full bg-brass px-9 py-4 text-lg font-semibold text-brass-foreground transition-colors hover:bg-brass-light">
              Enrol now
            </Link>
            <CallLink className="rounded-full border border-foreground/30 px-9 py-4 text-lg font-semibold text-foreground transition-colors hover:border-foreground" />
          </div>
        </div>
      </section>
    </>
  );
}
