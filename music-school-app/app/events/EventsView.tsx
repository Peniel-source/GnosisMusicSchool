"use client";

import Link from "next/link";
import { CalendarPlus, Phone } from "lucide-react";
import EventCard from "@/components/EventCard";
import PageStage from "@/components/story/PageStage";
import { splitEvents } from "@/lib/events";
import { useToday } from "@/lib/hooks/use-today";
import { SCHOOL_PHONE_DISPLAY } from "@/lib/submitForm";

export default function EventsView() {
  const today = useToday();
  const { upcoming, ongoing, past } = splitEvents(today);

  return (
    <>
      <PageStage
        title="Life at Gnosis, on stage"
        lead="Recitals, carol services, workshops and showcases. Family and friends are always welcome. RSVP so we can save you a seat."
        shape="stave"
      />
      <div className="paper bg-background px-4 pt-20 pb-20">
      <div className="max-w-7xl mx-auto sm:px-2 lg:px-4">
        <Section title="Upcoming">
          {upcoming.length > 0 ? (
            <Grid>
              {upcoming.map((e, i) => (
                <EventCard key={e.slug} event={e} index={i} />
              ))}
            </Grid>
          ) : (
            <div className="bg-surface border border-dashed border-border rounded-2xl p-8 sm:p-10 text-center">
              <div className="w-14 h-14 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center mx-auto mb-4">
                <CalendarPlus className="w-6 h-6 text-primary" />
              </div>
              <h3 className="font-heading font-bold text-xl text-foreground mb-2">New dates coming soon</h3>
              <p className="text-sm text-muted-foreground max-w-md mx-auto mb-5">
                We&apos;re planning the next recitals and showcases. Follow the workshops below to hear first, or
                call us on {SCHOOL_PHONE_DISPLAY}.
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-2 bg-brass text-brass-foreground font-semibold px-6 py-2.5 rounded-full hover:bg-brass-light transition-colors"
                >
                  Ask about events
                </Link>
                <a
                  href="tel:+233265410878"
                  className="inline-flex items-center gap-2 border border-border text-foreground font-semibold px-6 py-2.5 rounded-full hover:border-primary/40 transition-colors"
                >
                  <Phone className="w-4 h-4" /> Call
                </a>
              </div>
            </div>
          )}
        </Section>

        {ongoing.length > 0 && (
          <Section title="All year round">
            <Grid>
              {ongoing.map((e, i) => (
                <EventCard key={e.slug} event={e} index={i} />
              ))}
            </Grid>
          </Section>
        )}

        {past.length > 0 && (
          <Section title="Past events">
            <Grid>
              {past.map((e, i) => (
                <EventCard key={e.slug} event={e} past index={i} />
              ))}
            </Grid>
          </Section>
        )}
      </div>
      </div>
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-16">
      <h2 className="headline text-foreground mb-8">{title}</h2>
      {children}
    </section>
  );
}

function Grid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">{children}</div>;
}
