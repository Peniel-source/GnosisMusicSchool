"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import { CalendarDays, Clock, MapPin, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { DEFAULT_EVENT_IMAGE, eventDateText, type SchoolEvent } from "@/lib/events";

interface EventCardProps {
  event: SchoolEvent;
  past?: boolean;
  index?: number;
}

export default function EventCard({ event, past = false, index = 0 }: EventCardProps) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const scale = useTransform(scrollYProgress, [0, 1], [1, 1.15]);
  const href = `/events/${event.slug}`;
  const cta = past
    ? event.gallery ? "See photos" : "View event"
    : event.rsvp === false
      ? "Event details"
      : event.ongoing
        ? "Get notified"
        : "RSVP";

  return (
    <motion.article
      ref={ref}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ delay: index * 0.1, duration: 0.5 }}
      className="group relative flex flex-col bg-surface border border-border rounded-2xl overflow-hidden hover:border-primary/40 transition-all duration-300 hover:shadow-[0_0_30px_oklch(0.72_0.155_182/15%)]"
    >
      <div className="relative h-40 sm:h-48 overflow-hidden">
        <motion.div style={{ scale }} className="absolute inset-0">
          <Image
            quality={90}
            src={event.image ?? DEFAULT_EVENT_IMAGE}
            alt=""
            fill
            sizes="(max-width: 768px) 100vw, 33vw"
            className="object-cover group-hover:scale-105 transition-all duration-500"
          />
        </motion.div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent" />
        <Badge className="absolute top-3 right-3 bg-primary text-primary-foreground border-0">{event.type}</Badge>
        {past && (
          <Badge className="absolute top-3 left-3 bg-background/85 text-muted-foreground border border-border backdrop-blur">
            Past event
          </Badge>
        )}
      </div>
      <div className="flex flex-col flex-1 p-6">
        <h3 className="font-heading font-bold text-xl text-foreground mb-3 group-hover:text-primary transition-colors">
          <Link href={href} className="after:absolute after:inset-0">
            {event.title}
          </Link>
        </h3>
        <p className="text-sm text-muted-foreground mb-4 leading-relaxed">{event.description}</p>
        <div className="flex flex-col gap-1.5 mb-5 mt-auto">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <CalendarDays className="w-4 h-4 text-primary shrink-0" />
            {eventDateText(event)}
          </div>
          {event.time && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className="w-4 h-4 text-primary shrink-0" />
              {event.time}
            </div>
          )}
          {event.location && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <MapPin className="w-4 h-4 text-primary shrink-0" />
              {event.location}
            </div>
          )}
        </div>
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary group-hover:gap-2.5 transition-all duration-200">
          {cta} <ArrowRight className="w-4 h-4" />
        </span>
      </div>
    </motion.article>
  );
}
