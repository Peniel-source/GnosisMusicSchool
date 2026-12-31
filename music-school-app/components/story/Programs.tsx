import Image from "next/image";
import Link from "next/link";

/**
 * One full-screen panel per class, from the youngest students up. Each panel
 * stays put while the next slides over it. This is plain CSS (.program-* in
 * globals.css), so no script runs while scrolling.
 */

const programs = [
  {
    key: "kids",
    title: "Special Class",
    who: "Ages 6 to 12",
    description:
      "Two-hour sessions that turn curiosity into real skill. Children build technique, confidence and a love of music in a class with discipline and plenty of encouragement.",
    features: ["One-on-one and group sessions", "Weekend and weekday options", "Annual performance showcase"],
    image: "/program-kids.jpeg",
    alt: "Two young students singing into microphones",
    focus: "30% 12%",
  },
  {
    key: "teens",
    title: "Royal Class",
    who: "Ages 13 to 20",
    description:
      "Serious training, matched to each student's energy and taste. We prepare teens to play at school, in church and in competitions.",
    features: ["Individual and group classes", "Performance preparation", "Theory and ear training"],
    image: "/program-teens.jpeg",
    alt: "A student speaking into a microphone on stage",
    focus: "42% 40%",
  },
  {
    key: "adults",
    title: "Executive Class",
    who: "Ages 21 and up",
    description:
      "It's never too late to learn. Start from exactly where you are, on a schedule that fits around work, at the studio, at home or online.",
    features: ["One-on-one lessons", "Flexible weekday and weekend hours", "Home tuition and online classes"],
    image: "/program-adults.jpeg",
    alt: "Four adult students together at the studio",
    focus: "55% 30%",
  },
  {
    key: "private",
    title: "Private and online",
    who: "Any age, any level",
    description:
      "Lessons shaped around your goals and your pace. Your instructor builds the plan with you, in Teshie, in your home or over a call.",
    features: ["Any instrument", "Home tuition on weekdays", "Online on weekdays and weekends"],
    image: "/program-private.jpeg",
    alt: "A student playing the keyboard on stage",
    focus: "62% 45%",
  },
];

export default function Programs() {
  return (
    <section id="programs" aria-label="Programs" className="relative bg-background">
      {programs.map((p, i) => (
        // Links such as /#program-teens land here. The spot is outside the
        // sticky panel, so it stays where the panel starts.
        <span key={p.key} id={`program-${p.key}`} aria-hidden className="absolute" style={{ top: `calc(${i} * var(--panel))` }} />
      ))}
      {programs.map((p) => (
        <article key={p.key} className="program-panel paper overflow-hidden bg-background lg:grid lg:grid-cols-[1.25fr_1fr]">
          <div className="relative h-[44svh] overflow-hidden lg:h-full">
            <div className="program-photo absolute -inset-y-[8%] inset-x-0">
              <Image quality={90} src={p.image} alt={p.alt} fill sizes="(max-width: 1024px) 100vw, 56vw" className="object-cover" style={{ objectPosition: p.focus }} />
            </div>
          </div>
          <div className="flex flex-col justify-center px-4 py-8 sm:px-10 lg:px-16 lg:pt-28 lg:pb-16">
            <h2 className="font-heading text-[clamp(2.3rem,5vw,5rem)] leading-[0.95] font-semibold tracking-[-0.035em] text-foreground">{p.title}</h2>
            <p className="mt-2 text-lg font-medium text-primary lg:mt-3 lg:text-xl">{p.who}</p>
            <p className="mt-4 max-w-[46ch] leading-relaxed text-muted-foreground lg:mt-6 lg:text-lg">{p.description}</p>
            <ul className="mt-4 max-w-md divide-y divide-border border-y border-border text-sm text-foreground lg:mt-8 lg:text-base">
              {p.features.map((f) => (
                <li key={f} className="py-2 lg:py-3">{f}</li>
              ))}
            </ul>
            <Link href="/registration" className="mt-5 self-start rounded-full bg-brass px-7 py-3 font-semibold text-brass-foreground transition-colors hover:bg-brass-light lg:mt-9">
              Enrol now
            </Link>
          </div>
        </article>
      ))}
    </section>
  );
}
