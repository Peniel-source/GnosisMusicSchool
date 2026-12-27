import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, Clock, MapPin, Ticket } from "lucide-react";
import { events, getEvent, eventDateText, DEFAULT_EVENT_IMAGE } from "@/lib/events";
import EventGallery from "@/components/EventGallery";
import EventRsvp from "./EventRsvp";

// Every event is known at build time, so build each page as static HTML.
export const dynamicParams = false;

export function generateStaticParams() {
  return events.map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const event = getEvent(slug);
  if (!event) return {};
  return {
    title: `${event.title} · ${eventDateText(event)} | Gnosis Fundamental Music Academy`,
    description: event.description,
  };
}

export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = getEvent(slug);
  if (!event) notFound();

  const facts = [
    { icon: CalendarDays, label: eventDateText(event) },
    event.time ? { icon: Clock, label: event.time } : null,
    event.location ? { icon: MapPin, label: event.location } : null,
    event.price ? { icon: Ticket, label: event.price } : null,
  ].filter((f) => f !== null);

  return (
    <div className="min-h-screen bg-background pt-24 pb-20 px-4">
      <div className="max-w-6xl mx-auto">
        <Link
          href="/events"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-primary transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4" /> All events
        </Link>

        <div className="grid lg:grid-cols-[1fr_minmax(0,420px)] gap-10 lg:gap-14 items-start">
          <div>
            <div className="relative aspect-[16/9] rounded-[24px] overflow-hidden border border-border/50 shadow-2xl mb-8">
              <Image
                quality={90}
                src={event.image ?? DEFAULT_EVENT_IMAGE}
                alt=""
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 640px"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
              <span className="absolute bottom-4 left-4 bg-primary text-primary-foreground text-xs font-semibold px-3 py-1 rounded-full">
                {event.type}
              </span>
            </div>
            <h1 className="font-heading font-black text-4xl sm:text-5xl text-foreground mb-5 text-balance">
              {event.title}
            </h1>
            <ul className="flex flex-col gap-2 mb-6">
              {facts.map(({ icon: Icon, label }) => (
                <li key={label} className="flex items-center gap-2.5 text-muted-foreground">
                  <Icon className="w-4 h-4 text-primary shrink-0" /> {label}
                </li>
              ))}
            </ul>
            <div className="space-y-4 text-foreground/85 leading-relaxed">
              <p>{event.description}</p>
              {event.details?.map((p) => <p key={p}>{p}</p>)}
            </div>
          </div>

          <div className="lg:sticky lg:top-28">
            <EventRsvp event={event} />
          </div>
        </div>

        {event.gallery && <EventGallery photos={event.gallery} title={event.title} />}
      </div>
    </div>
  );
}
