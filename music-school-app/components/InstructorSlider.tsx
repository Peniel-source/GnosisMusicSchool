"use client";

import React, { useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";
import Link from "next/link";

import type { Instructor } from "@/lib/instructors";

export default function InstructorSlider({ instructors }: { instructors: Instructor[] }) {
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
                quality={90}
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

              <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                <Link
                  href={`/instructors/${current.slug}`}
                  className="inline-flex items-center gap-2 bg-primary text-primary-foreground font-semibold text-sm px-5 py-2.5 rounded-full teal-glow hover:opacity-90 transition-all"
                >
                  View profile &amp; book
                </Link>
                <Link
                  href="/about#instructors"
                  className="inline-flex items-center gap-2 text-foreground font-bold hover:text-primary transition-colors group"
                >
                  Meet All Instructors{" "}
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
