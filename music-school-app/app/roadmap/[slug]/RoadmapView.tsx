import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { allRoadmapSlugs, instrumentToSlug, slugToRoadmap } from "@/lib/roadmap";
import { isBookableInstrument } from "@/lib/instructors";

/**
 * Instrument roadmap page. A calm, readable layout that follows the site theme
 * (light by default, dark when the visitor switches): a short intro, a phase
 * overview, then each phase with its milestones and skills. No scroll effects.
 */

// Roadmap names that don't match a bookable instrument directly.
function bookingInstrument(instrument: string): string | null {
  if (isBookableInstrument(instrument)) return instrument;
  if (/guitar/i.test(instrument) && !/bass/i.test(instrument)) return "Guitar";
  return null;
}

export default function RoadmapView({ slug }: { slug: string }) {
  const roadmap = slugToRoadmap(slug);
  if (!roadmap) notFound();

  const { instrument, tagline, phases } = roadmap;
  const milestoneCount = phases.reduce((n, p) => n + p.milestones.length, 0);
  const firstLevel = phases[0]?.level;
  const lastLevel = phases[phases.length - 1]?.level;

  const bookFor = bookingInstrument(instrument);
  const bookHref = bookFor ? `/book?instrument=${encodeURIComponent(bookFor)}` : "/book";

  const otherRoadmaps = allRoadmapSlugs()
    .filter((s) => s !== slug)
    .map((s) => ({ slug: s, name: slugToRoadmap(s)!.instrument }));

  return (
    <div className="bg-background pt-24 pb-20 sm:pt-28">
      {/* ── Intro ── */}
      <header className="mx-auto max-w-5xl px-4 sm:px-6">
        <Link
          href="/#instruments"
          className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" /> All instruments
        </Link>

        <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-primary">
          Learning roadmap
        </p>
        <h1 className="font-heading text-4xl font-bold leading-tight text-foreground sm:text-5xl">
          {instrument}
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          {tagline} Here is how lessons usually progress, phase by phase. Every student moves at
          their own pace, and your instructor adjusts the plan to suit you.
        </p>

        <dl className="mt-8 grid max-w-xl grid-cols-3 divide-x divide-border rounded-xl border border-border bg-card">
          <div className="px-4 py-3">
            <dt className="text-xs text-muted-foreground">Phases</dt>
            <dd className="mt-0.5 text-lg font-semibold text-foreground">{phases.length}</dd>
          </div>
          <div className="px-4 py-3">
            <dt className="text-xs text-muted-foreground">Milestones</dt>
            <dd className="mt-0.5 text-lg font-semibold text-foreground">{milestoneCount}</dd>
          </div>
          <div className="px-4 py-3">
            <dt className="text-xs text-muted-foreground">Levels</dt>
            <dd className="mt-0.5 text-sm font-semibold leading-snug text-foreground sm:leading-7">
              {firstLevel} to {lastLevel}
            </dd>
          </div>
        </dl>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href={bookHref}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-teal-dark"
          >
            Book an intro lesson (GH₵50) <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 rounded-full border border-border px-6 py-3 text-sm font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
          >
            Ask a question
          </Link>
        </div>
      </header>

      {/* ── Phase overview ── */}
      <nav aria-label="Phases" className="mx-auto mt-14 max-w-5xl px-4 sm:px-6">
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {phases.map((phase) => (
            <li key={phase.number}>
              <a
                href={`#phase-${phase.number}`}
                className="flex h-full flex-col rounded-xl border border-border bg-surface px-4 py-4 transition-colors hover:border-primary/50"
              >
                <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                  Phase {phase.number}
                </span>
                <span className="mt-1 font-heading text-lg font-semibold text-foreground">
                  {phase.name}
                </span>
                <span className="mt-1 text-sm text-muted-foreground">
                  {phase.level} · {phase.duration}
                </span>
              </a>
            </li>
          ))}
        </ol>
      </nav>

      {/* ── Phases ── */}
      <div className="mx-auto mt-16 max-w-5xl px-4 sm:px-6">
        <ol className="relative">
          {phases.map((phase, pi) => (
            <li
              key={phase.number}
              id={`phase-${phase.number}`}
              className="relative scroll-mt-28 pb-14 pl-12 last:pb-0 sm:pl-16"
            >
              {/* Timeline rail + marker */}
              {pi < phases.length - 1 && (
                <span
                  aria-hidden
                  className="absolute left-[15px] top-9 bottom-0 w-px bg-border sm:left-[19px]"
                />
              )}
              <span
                aria-hidden
                className="absolute left-0 top-0 flex h-8 w-8 items-center justify-center rounded-full border border-primary/40 bg-background text-sm font-semibold text-primary sm:h-10 sm:w-10"
              >
                {phase.number}
              </span>

              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <h2 className="font-heading text-2xl font-bold text-foreground sm:text-3xl">
                  {phase.name}
                </h2>
                <p className="text-sm text-muted-foreground">
                  Phase {phase.number} · {phase.level} · {phase.duration}
                </p>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {phase.milestones.map((ms, mi) => (
                  <section
                    key={ms.title}
                    className="rounded-xl border border-border bg-card p-5"
                  >
                    <p className="text-xs font-medium text-muted-foreground">
                      Milestone {phase.number}.{mi + 1}
                    </p>
                    <h3 className="mt-1 text-base font-semibold text-card-foreground">
                      {ms.title}
                    </h3>
                    <ul className="mt-3 space-y-2">
                      {ms.skills.map((skill) => (
                        <li
                          key={skill}
                          className="flex items-start gap-2 text-sm leading-relaxed text-muted-foreground"
                        >
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                          {skill}
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            </li>
          ))}
        </ol>
      </div>

      {/* ── Closing CTA ── */}
      <section className="mx-auto mt-20 max-w-5xl px-4 sm:px-6">
        <div className="rounded-2xl border border-border bg-surface px-6 py-10 text-center sm:px-10">
          <h2 className="font-heading text-2xl font-bold text-foreground sm:text-3xl">
            Start with an intro lesson
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
            Meet an instructor, play a little, and we&apos;ll work out where you are on the{" "}
            {instrument.toLowerCase()} roadmap and what to focus on first.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href={bookHref}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-teal-dark"
            >
              Book an intro lesson (GH₵50) <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/pricing"
              className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-6 py-3 text-sm font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
            >
              See pricing
            </Link>
          </div>
        </div>

        {/* Other roadmaps */}
        <div className="mt-12">
          <p className="mb-3 text-sm font-semibold text-foreground">Other roadmaps</p>
          <ul className="flex flex-wrap gap-2">
            {otherRoadmaps.map((r) => (
              <li key={r.slug}>
                <Link
                  href={`/roadmap/${instrumentToSlug(r.name)}`}
                  className="inline-block rounded-full border border-border px-4 py-1.5 text-sm text-muted-foreground transition-colors hover:border-primary hover:text-primary"
                >
                  {r.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
