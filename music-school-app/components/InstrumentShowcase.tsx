"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { instrumentToSlug } from "@/lib/roadmap";
import { instrumentArt, LINE, type ArtPart } from "./instrument-art";

export type ShowcaseInstrument = { name: string; image: string; description: string };

/**
 * "Instruments We Teach" as a stack of cards, one instrument each. A card
 * rests in place while its line drawing traces itself, and the next card
 * slides over it only as you keep scrolling. The stacking and the drawing are
 * plain CSS (.stack-card and .ia-art in globals.css), so nothing runs on scroll.
 */

/** Which side of a photo to keep when it is cropped, where the middle misses the player. */
const photoFocus: Record<string, string> = { "Lead Guitar": "8% 50%" };

function Drawing({ parts }: { parts: ArtPart[] }) {
  const ref = useRef<SVGSVGElement>(null);
  const [drawn, setDrawn] = useState(false);

  // Start drawing once most of it is on screen, and only the first time.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setDrawn(true);
        observer.disconnect();
      },
      { threshold: 0.6 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <svg
      ref={ref}
      viewBox="0 0 300 300"
      data-drawn={drawn || undefined}
      className="ia-art h-full w-full text-foreground"
      fill="none"
      stroke="currentColor"
      strokeWidth={LINE}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {parts.map((part, i) => (
        <g key={part.key} style={{ "--part": i } as CSSProperties}>
          {part.el}
        </g>
      ))}
    </svg>
  );
}

function InstrumentCard({ inst, i, count }: { inst: ShowcaseInstrument; i: number; count: number }) {
  return (
    <article
      style={{ "--i": i } as CSSProperties}
      className="stack-card flex flex-col overflow-hidden rounded-3xl border border-border bg-card p-3 dark:border-white/15 shadow-[0_-6px_16px_-8px_rgb(0_0_0/0.18)] lg:flex-row"
    >
      <div className="relative min-h-44 flex-1 overflow-hidden rounded-2xl lg:min-h-0 lg:flex-[1.35]">
        <Image
          quality={90}
          src={inst.image}
          alt={`${inst.name} lessons at Gnosis`}
          fill
          sizes="(max-width: 1024px) 100vw, 55vw"
          className="object-cover"
          style={{ objectPosition: photoFocus[inst.name] }}
        />
      </div>

      <div className="flex flex-col px-2 pt-3 pb-2 sm:p-6 lg:min-h-0 lg:flex-1 lg:p-10">
        <div className="flex items-center justify-between gap-4 lg:contents">
          <div className="lg:order-2">
            <p className="mb-1 text-sm font-semibold tracking-widest text-muted-foreground">
              {i + 1} of {count}
            </p>
            <h3 className="font-heading text-3xl font-black leading-none text-foreground sm:text-5xl">{inst.name}</h3>
          </div>
          <div className="h-32 w-32 shrink-0 sm:h-44 sm:w-44 lg:order-1 lg:mb-6 lg:h-auto lg:min-h-0 lg:w-full lg:flex-1 lg:shrink">
            <Drawing parts={instrumentArt[inst.name]} />
          </div>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base lg:order-3 lg:mt-4">{inst.description}</p>
        <Link
          href={`/roadmap/${instrumentToSlug(inst.name)}`}
          className="group mt-4 inline-flex items-center gap-2 self-start text-sm font-semibold text-primary lg:order-4 lg:mt-5"
        >
          View the {inst.name.toLowerCase()} roadmap
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
    </article>
  );
}

export default function InstrumentShowcase({ instruments }: { instruments: ShowcaseInstrument[] }) {
  return (
    <section id="instruments" className="bg-surface py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 lg:mb-12">
          <h2 className="font-heading text-3xl font-bold text-foreground sm:text-4xl lg:text-5xl">Instruments We Teach</h2>
          <p className="mt-3 max-w-2xl text-balance text-muted-foreground">
            Six instruments, from classical piano to electric guitar. Take them one at a time.
          </p>
        </div>
        <div>
          {instruments.flatMap((inst, i) => [
            <InstrumentCard key={inst.name} inst={inst} i={i} count={instruments.length} />,
            <div key={`${inst.name}-rest`} aria-hidden className="stack-rest" />,
          ])}
        </div>
      </div>
    </section>
  );
}
