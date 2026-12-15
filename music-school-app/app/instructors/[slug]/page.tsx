import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CalendarCheck, Map } from "lucide-react";
import { findInstructor } from "@/lib/instructors";
import { getInstructors } from "@/lib/instructors-server";

// Profiles are built ahead of time; an instructor added later in the admin
// portal gets their page built on first visit.
export const dynamicParams = true;

export async function generateStaticParams() {
  return (await getInstructors()).map((i) => ({ slug: i.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const instructor = findInstructor(await getInstructors(), slug);
  if (!instructor) return {};
  return {
    title: `${instructor.name} · ${instructor.instrument} | Gnosis Fundamental Music Academy`,
    description: `${instructor.role} at Gnosis Fundamental Music Academy. Book a trial lesson with ${instructor.shortName}.`,
  };
}

export default async function InstructorPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const instructors = await getInstructors();
  const instructor = findInstructor(instructors, slug);
  if (!instructor) notFound();

  const bookHref = `/book?instructor=${instructor.slug}`;
  const others = instructors
    .filter((i) => i.slug !== instructor.slug)
    .sort(
      (a, b) =>
        Number(b.teaches.some((t) => instructor.teaches.includes(t))) -
        Number(a.teaches.some((t) => instructor.teaches.includes(t))),
    )
    .slice(0, 3);

  return (
    <div className="min-h-screen bg-background pt-24 pb-20 px-4">
      <div className="max-w-6xl mx-auto">
        <Link
          href="/about#instructors"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-primary transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4" /> All instructors
        </Link>

        <div className="grid lg:grid-cols-[minmax(0,440px)_1fr] gap-10 lg:gap-16 items-start">
          {/* Portrait */}
          <div className="relative mx-auto w-full max-w-[440px] aspect-[4/5] rounded-[24px] sm:rounded-[32px] overflow-hidden border border-border/50 shadow-2xl">
            <Image
              quality={90}
              src={instructor.image}
              alt={instructor.name}
              fill
              priority
              sizes="(max-width: 1024px) 90vw, 440px"
              className="object-cover"
              style={{ objectPosition: instructor.objectPosition ?? "center" }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent via-45% to-transparent" />
            <div className="absolute bottom-5 sm:bottom-8 left-5 sm:left-8 right-5 text-white">
              <p className="font-heading font-black text-2xl sm:text-3xl leading-tight">{instructor.instrument}</p>
            </div>
          </div>

          {/* Details */}
          <div>
            <p className="text-primary font-semibold uppercase tracking-widest text-xs mb-3">{instructor.role}</p>
            <h1 className="font-heading font-black text-4xl sm:text-5xl text-foreground leading-tight mb-5 text-balance">
              {instructor.name}
            </h1>

            <div className="flex flex-wrap gap-2 mb-6">
              {instructor.tags.map((tag) => (
                <span
                  key={tag}
                  className="text-xs font-semibold bg-primary/10 border border-primary/25 text-primary px-3 py-1 rounded-full"
                >
                  {tag}
                </span>
              ))}
            </div>

            <p className="text-muted-foreground leading-relaxed text-base sm:text-lg mb-8">{instructor.bio}</p>

            {/* Booking card */}
            <div className="bg-surface border border-border rounded-2xl p-6 sm:p-7 mb-8">
              <div className="flex items-start gap-3 mb-4">
                <div className="w-10 h-10 shrink-0 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center">
                  <CalendarCheck className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h2 className="font-heading font-bold text-xl text-foreground">
                    Book a trial lesson with {instructor.shortName}
                  </h2>
                  <p className="text-sm font-semibold text-primary mt-0.5">GH₵50 trial lesson</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Teaches {instructor.teaches.join(" and ").toLowerCase()}. Pick a day and time that suits you, and
                    the school will call or WhatsApp you to confirm.
                  </p>
                </div>
              </div>
              <Link
                href={bookHref}
                className="group inline-flex items-center gap-2 bg-primary text-primary-foreground font-bold px-7 py-3 rounded-full teal-glow hover:opacity-90 transition-all"
              >
                Book with {instructor.shortName}
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>

            {/* Roadmaps */}
            {instructor.roadmaps.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                  What you&apos;ll learn
                </p>
                <div className="flex flex-wrap gap-3">
                  {instructor.roadmaps.map((r) => (
                    <Link
                      key={r.slug}
                      href={`/roadmap/${r.slug}`}
                      className="inline-flex items-center gap-2 border border-border rounded-full px-4 py-2 text-sm font-medium text-foreground hover:border-primary/50 hover:text-primary transition-colors"
                    >
                      <Map className="w-4 h-4" /> {r.label} roadmap
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Other instructors */}
        <div className="mt-20">
          <h2 className="font-heading font-bold text-2xl sm:text-3xl text-foreground mb-6">More instructors</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {others.map((o) => (
              <Link
                key={o.slug}
                href={`/instructors/${o.slug}`}
                className="group bg-surface border border-border rounded-2xl overflow-hidden hover:border-primary/40 transition-all"
              >
                <div className="relative h-52 overflow-hidden">
                  <Image
                    quality={90}
                    src={o.cardImage}
                    alt={o.name}
                    fill
                    sizes="(max-width: 640px) 100vw, 33vw"
                    className="object-cover object-[50%_22%] group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="p-4">
                  <p className="font-heading font-bold text-foreground">{o.name}</p>
                  <p className="text-sm text-primary">{o.instrument}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
