"use client";

import React, { useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";
import Link from "next/link";

interface Instructor {
  name: string;
  role: string;
  instrument: string;
  image: string;
  objectPosition?: string;
  bio: string;
  tags: string[];
}

const instructors: Instructor[] = [
  {
    name: "Dr. Elisha Opoku Adams",
    role: "Founder & CEO · Principal Instructor",
    instrument: "Piano & Voicing",
    image: "/ceo1-img1.jpeg",
    objectPosition: "50% 18%",
    bio: "With over 15 years of live performance and music education experience, Dr. Elisha holds a PhD and ThD from Immanuel Bible Institute & Seminary, Brooklyn USA. He is ABRSM Grade 5 certified and teaches piano from beginner to advanced — preparing students for ABRSM exams with deep expertise in music theory, ear training, harmonization, and timing.",
    tags: ["ABRSM Certified", "15+ Years", "Piano · Voicing"],
  },
  {
    name: "Mr. Benjamin Bill Camara-Williams",
    role: "Bass Guitar & Voicing Instructor",
    instrument: "Bass Guitar & Voicing",
    image: "/bass4-inst.jpeg",
    objectPosition: "58% 30%",
    bio: "Born in Liberia and raised in Ghana's vibrant musical culture, Benjamin brings over two decades of experience as a Bassist, Music Producer, Songwriter, Music Director, and Studio Engineer. His teaching blends academic precision with musical soul, moving students beyond 'playing by ear' across Jazz, Pop, Reggae, and traditional styles.",
    tags: ["20+ Years", "Bass · Voicing", "Producer & Songwriter"],
  },
  {
    name: "Mr. Moses Jonathan - M. J.",
    role: "Lead Guitar Instructor",
    instrument: "Lead Guitar",
    image: "/guitar-instructor.jpeg",
    objectPosition: "50% 25%",
    bio: "Raised in Nigeria with over 10 years as a recording and performing musician, Mr. M.J is a singer, songwriter, and creative collaborator. His experience across gospel, afrobeats, rock, jazz, blues, pop, reggae, and highlife creates a dynamic, supportive learning environment. He believes music is a powerful tool for communicating and connecting cultures.",
    tags: ["10+ Years", "Lead Guitar", "Multi-Genre"],
  },
  {
    name: "Mr. Kojo Branham",
    role: "Drums Instructor",
    instrument: "Drums",
    image: "/instructor-img2.jpeg",
    objectPosition: "54% 20%",
    bio: "A skilled drummer with deep experience in live performance and music education. Mr. Branham brings dedication and rhythmic mastery to every session, helping students develop coordination, timing, and a strong sense of groove — from complete beginners through to advanced players.",
    tags: ["Live Performer", "Drums", "All Levels"],
  },
  {
    name: "Mr. Mattex Dee",
    role: "Saxophone Instructor",
    instrument: "Saxophone",
    image: "/instrument-brass.jpeg",
    objectPosition: "32% 25%",
    bio: "Mr. Mattex Dee is Gnosis's resident saxophone specialist, bringing passion and technical expertise to every lesson. He guides students through breath control, tone development, and musical expression — covering a range of styles to nurture well-rounded saxophonists.",
    tags: ["Saxophone", "Breath & Tone", "Multi-Style"],
  },
  {
    name: "Mr. Savior Tunyo",
    role: "Voicing Instructor",
    instrument: "Voicing",
    image: "/voice-img.jpeg",
    objectPosition: "50% 30%",
    bio: "A dedicated vocal instructor who helps students discover and develop their natural voice. Mr. Tunyo nurtures confidence, range, and expressiveness in students across all age groups and experience levels.",
    tags: ["Voicing", "All Ages", "Stage Confidence"],
  },
  {
    name: "Mr. Elijah Opoku",
    role: "Piano Instructor",
    instrument: "Piano",
    image: "/piano2-inst.jpeg",
    objectPosition: "50% 20%",
    bio: "An experienced piano instructor at Gnosis, dedicated to developing strong foundational technique and musical understanding. His patient, structured approach ensures consistent progress from the very first lesson.",
    tags: ["Piano", "Foundational", "All Levels"],
  },
  {
    name: "Mr. Matthew Odamptten",
    role: "Piano Instructor",
    instrument: "Piano",
    image: "/piano-inst.jpeg",
    objectPosition: "61% 40%",
    bio: "Mr. Matthew Odamptten covers scales, theory, repertoire, and sight-reading — helping students at every level grow into confident, well-rounded pianists through an enthusiastic and methodical teaching style.",
    tags: ["Piano", "Theory & Repertoire", "Sight-Reading"],
  },
];

export default function InstructorSlider() {
  const [index, setIndex] = useState(0);

  const next = () => setIndex((prev) => (prev + 1) % instructors.length);
  const prev = () => setIndex((prev) => (prev - 1 + instructors.length) % instructors.length);

  const current = instructors[index];

  return (
    <div className="relative w-full max-w-6xl mx-auto px-4 py-8 sm:py-14 lg:py-20 overflow-hidden">
      <div className="grid lg:grid-cols-[minmax(0,440px)_1fr] gap-8 lg:gap-16 items-center">

        {/* Image card */}
        <div className="relative">
          <AnimatePresence mode="wait">
            <motion.div
              key={index}
              initial={{ opacity: 0, x: 50, scale: 0.95 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: -50, scale: 0.95 }}
              transition={{ duration: 0.5, ease: [0.32, 0.72, 0, 1] }}
              className="relative mx-auto w-full max-w-[440px] aspect-[4/5] rounded-[24px] sm:rounded-[32px] overflow-hidden border border-border/50 shadow-2xl"
            >
              <Image
                src={current.image}
                alt={current.name}
                fill
                sizes="(max-width: 1024px) 90vw, 440px"
                className="object-cover"
                style={{ objectPosition: current.objectPosition ?? "center" }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/5 via-40% to-transparent" />

              {/* Counter badge */}
              <div className="absolute top-4 sm:top-6 right-4 sm:right-6 bg-background/30 backdrop-blur-md border border-white/20 rounded-full px-3 py-1 text-white text-xs font-bold tracking-widest">
                {String(index + 1).padStart(2, "0")} / {String(instructors.length).padStart(2, "0")}
              </div>

              {/* Bottom overlay: instrument + role */}
              <div className="absolute bottom-4 sm:bottom-8 left-4 sm:left-8 right-16 sm:right-20 text-white">
                <motion.h3
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="font-heading font-black text-2xl sm:text-3xl lg:text-4xl mb-1 leading-tight"
                >
                  {current.instrument}
                </motion.h3>
                <motion.p
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="text-white/75 text-sm sm:text-base"
                >
                  {current.role}
                </motion.p>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Navigation */}
          <div className="flex items-center justify-center lg:justify-start gap-3 mt-6 mx-auto max-w-[440px]">
            <button
              onClick={prev}
              aria-label="Previous instructor"
              className="w-11 h-11 rounded-full bg-surface border border-border flex items-center justify-center hover:bg-primary/10 hover:border-primary/40 transition-all"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={next}
              aria-label="Next instructor"
              className="w-11 h-11 rounded-full bg-surface border border-border flex items-center justify-center hover:bg-primary/10 hover:border-primary/40 transition-all"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            {/* Clickable dots */}
            <div className="flex gap-1.5 ml-3">
              {instructors.map((inst, i) => (
                <button
                  key={i}
                  onClick={() => setIndex(i)}
                  aria-label={`Go to ${inst.name}`}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    i === index ? "w-8 bg-primary" : "w-2 bg-border hover:bg-primary/40"
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Content side */}
        <div className="flex flex-col justify-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.4 }}
            >
              <h4 className="font-heading font-bold text-2xl sm:text-3xl text-foreground mb-1 leading-tight">
                {current.name}
              </h4>
              <p className="text-primary font-semibold mb-5 uppercase tracking-widest text-xs">
                {current.role}
              </p>

              {/* Tags */}
              <div className="flex flex-wrap gap-2 mb-5">
                {current.tags.map((tag) => (
                  <span
                    key={tag}
                    className="text-xs font-semibold bg-primary/10 border border-primary/25 text-primary px-3 py-1 rounded-full"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <p className="text-muted-foreground leading-relaxed text-sm sm:text-base mb-6 sm:mb-8">
                {current.bio}
              </p>

              <Link
                href="/about#instructors"
                className="inline-flex items-center gap-2 text-foreground font-bold hover:text-primary transition-colors group"
              >
                Meet All Instructors{" "}
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
