"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import SectionWrapper from "@/components/SectionWrapper";
import AntigravityTextReveal from "@/components/AntigravityTextReveal";
import EventCard from "@/components/EventCard";
import { splitEvents } from "@/lib/events";
import { useToday } from "@/lib/hooks/use-today";

/**
 * Homepage events: upcoming dated events first, then regular (ongoing) ones.
 * If that's fewer than three, the most recent past events fill the row,
 * marked "Past event", so the section never looks empty or stale.
 */
export default function HomeEvents() {
  const today = useToday();
  const { upcoming, ongoing, past } = splitEvents(today);
  const current = [...upcoming, ...ongoing].slice(0, 3);
  const fill = past.slice(0, Math.max(0, 3 - current.length));
  const hasDated = upcoming.length > 0;

  return (
    <SectionWrapper variant="default" id="events">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5 }}
        className="text-center mb-14"
      >
        <h2 className="font-heading font-bold text-3xl sm:text-4xl lg:text-5xl text-foreground mb-4 text-balance">
          <AntigravityTextReveal text={hasDated ? "Upcoming Events" : "Events at Gnosis"} />
        </h2>
        <p className="text-muted-foreground max-w-xl mx-auto">
          Annual performances and workshops — life at Gnosis is always in rhythm.
        </p>
      </motion.div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {current.map((event, i) => (
          <EventCard key={event.slug} event={event} index={i} />
        ))}
        {fill.map((event, i) => (
          <EventCard key={event.slug} event={event} past index={current.length + i} />
        ))}
      </div>
      <div className="text-center mt-10">
        <Link
          href="/events"
          className="inline-flex items-center gap-2 border border-primary/40 text-primary font-semibold px-6 py-3 rounded-full hover:bg-primary/10 transition-colors"
        >
          See all events <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </SectionWrapper>
  );
}
