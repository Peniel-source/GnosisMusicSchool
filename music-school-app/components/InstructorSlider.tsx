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
  bio: string;
}

const instructors: Instructor[] = [
  {
    name: "Dr. Elisha Opoku Adams",
    role: "Founder & CEO · Principal Instructor",
    instrument: "Piano & Voicing",
    image: "/ceo-img.jpeg",
    bio: "With over 15 years of live performance and music education experience, Dr. Elisha holds a PhD and ThD from Immanuel Bible Institute & Seminary, Brooklyn USA. He is ABRSM Grade 5 certified and teaches piano from beginner to advanced — preparing students for ABRSM exams with deep expertise in music theory, ear training, harmonization, and timing."
  },
  {
    name: "Mr. Benjamin Bill Camara-Williams",
    role: "Bass Guitar & Voicing Instructor",
    instrument: "Bass Guitar & Voicing",
    image: "/studio-main.png",
    bio: "Born in Liberia and raised in Ghana's vibrant musical culture, Benjamin brings over two decades of experience as a Bassist, Music Producer, Songwriter, Music Director, and Studio Engineer. His teaching blends academic precision with musical soul, moving students beyond 'playing by ear' across Jazz, Pop, Reggae, and traditional styles."
  },
  {
    name: "Mr. M. J",
    role: "Lead Guitar Instructor",
    instrument: "Lead Guitar",
    image: "/guitar-instructor.jpeg",
    bio: "Raised in Nigeria with over 10 years as a recording and performing musician, Mr. M.J is a singer, songwriter, and creative collaborator. His experience across gospel, afrobeats, rock, jazz, blues, pop, reggae, and highlife creates a dynamic, supportive learning environment. He believes music is a powerful tool for communicating and connecting cultures."
  },
  {
    name: "Mr. Branham Gyamfi",
    role: "Drums Instructor",
    instrument: "Drums",
    image: "/instructor-imgg.jpeg",
    bio: "A skilled drummer with deep experience in live performance and music education. Mr. Gyamfi brings dedication and rhythmic mastery to every session, helping students develop coordination, timing, and a strong sense of groove — from complete beginners through to advanced players."
  },
  {
    name: "Mr. Mattex Dee",
    role: "Saxophone Instructor",
    instrument: "Saxophone",
    image: "/studio-main.png",
    bio: "Mr. Mattex Dee is Gnosis's resident saxophone specialist, bringing passion and technical expertise to every lesson. He guides students through breath control, tone development, and musical expression — covering a range of styles to nurture well-rounded saxophonists."
  },
  {
    name: "Mr. Savior Tunyo",
    role: "Voicing Instructor",
    instrument: "Voicing",
    image: "/studio-main.png",
    bio: "Mr. Savior Tunyo is a dedicated vocal instructor who helps students discover and develop their natural voice. Specialising in voicing and singing technique, he nurtures confidence, range, and expressiveness in students across all age groups and experience levels."
  },
  {
    name: "Mr. Elijah Opoku",
    role: "Piano Instructor",
    instrument: "Piano",
    image: "/studio-main.png",
    bio: "Mr. Elijah Opoku is an experienced piano instructor at Gnosis Music School, dedicated to developing strong foundational technique and musical understanding in his students. His patient, structured approach ensures consistent progress from the very first lesson."
  },
  {
    name: "Mr. Matthew Odamptten",
    role: "Piano Instructor",
    instrument: "Piano",
    image: "/studio-main.png",
    bio: "Mr. Matthew Odamptten brings enthusiasm and expertise to the piano studio at Gnosis. His teaching covers scales, theory, repertoire, and sight-reading, helping students at every level grow into confident, well-rounded pianists."
  },
];

export default function InstructorSlider() {
  const [index, setIndex] = useState(0);

  const next = () => setIndex((prev) => (prev + 1) % instructors.length);
  const prev = () => setIndex((prev) => (prev - 1 + instructors.length) % instructors.length);

  const current = instructors[index];

  return (
    <div className="relative w-full max-w-6xl mx-auto px-4 py-8 sm:py-14 lg:py-20 overflow-hidden">
      <div className="grid lg:grid-cols-[1fr_400px] gap-8 lg:gap-12 items-center">
        {/* Card Stack / Active Card */}
        <div className="relative">
          <AnimatePresence mode="wait">
            <motion.div
              key={index}
              initial={{ opacity: 0, x: 50, scale: 0.95 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: -50, scale: 0.95 }}
              transition={{ duration: 0.5, ease: [0.32, 0.72, 0, 1] }}
              className="relative aspect-[4/3] sm:aspect-[16/9] rounded-[20px] sm:rounded-[40px] overflow-hidden border border-border/50 shadow-2xl"
            >
              <Image
                src={current.image}
                alt={current.name}
                fill
                sizes="(max-width: 1024px) 100vw, 60vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
              <div className="absolute bottom-4 sm:bottom-10 left-4 sm:left-10 text-white">
                <motion.h3
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="font-heading font-black text-2xl sm:text-4xl lg:text-6xl mb-1 sm:mb-2"
                >
                  {current.instrument}
                </motion.h3>
                <motion.p 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="text-white/80 text-lg"
                >
                  {current.role}
                </motion.p>
              </div>
              
              {/* Play-like Button Decoration */}
              <div className="absolute bottom-4 sm:bottom-10 right-4 sm:right-10 w-10 h-10 sm:w-16 sm:h-16 rounded-full bg-background/20 backdrop-blur-md border border-white/20 flex items-center justify-center">
                <ArrowRight className="w-6 h-6 text-white" />
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Navigation Dots/Buttons */}
          <div className="flex items-center gap-4 mt-8">
             <button 
              onClick={prev}
              className="w-12 h-12 rounded-full bg-surface border border-border flex items-center justify-center hover:bg-primary/10 hover:border-primary/40 transition-all"
             >
               <ChevronLeft className="w-5 h-5" />
             </button>
             <button 
              onClick={next}
              className="w-12 h-12 rounded-full bg-surface border border-border flex items-center justify-center hover:bg-primary/10 hover:border-primary/40 transition-all"
             >
               <ChevronRight className="w-5 h-5" />
             </button>
             <div className="flex gap-2 ml-4">
               {instructors.map((_, i) => (
                 <div 
                  key={i} 
                  className={`h-1.5 rounded-full transition-all duration-300 ${i === index ? "w-8 bg-primary" : "w-2 bg-border"}`}
                 />
               ))}
             </div>
          </div>
        </div>

        {/* Content Side */}
        <div className="flex flex-col justify-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.4 }}
            >
              <h4 className="font-heading font-bold text-2xl text-foreground mb-1">{current.name}</h4>
              <p className="text-primary font-semibold mb-6 uppercase tracking-widest text-xs">{current.role}</p>
              <p className="text-muted-foreground leading-relaxed text-base sm:text-lg mb-6 sm:mb-8">
                {current.bio}
              </p>
              <Link 
                href="/about#instructors" 
                className="inline-flex items-center gap-2 text-foreground font-bold hover:text-primary transition-colors group"
              >
                View Case <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
