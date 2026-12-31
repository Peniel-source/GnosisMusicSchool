import Link from "next/link";
import AntigravityTextReveal from "../AntigravityTextReveal";
import StringsBand from "./StringsBand";

/** The dark closing call that ends a page. */
export default function CallToPlay({
  title,
  text,
  href = "/registration",
  action = "Enrol now",
}: {
  title: string;
  text: string;
  href?: string;
  action?: string;
}) {
  return (
    <section data-stage className="stage relative isolate overflow-hidden py-28 text-center lg:py-40">
      <StringsBand className="-z-10" />
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <h2 className="font-heading text-[clamp(2.6rem,7vw,6rem)] leading-[0.97] font-semibold tracking-[-0.035em] text-balance text-foreground">
          <AntigravityTextReveal text={title} />
        </h2>
        <p className="mx-auto mt-6 max-w-[46ch] text-lg leading-relaxed text-foreground/80">{text}</p>
        <Link href={href} className="mt-9 inline-block rounded-full bg-brass px-9 py-4 text-lg font-semibold text-brass-foreground transition-colors hover:bg-brass-light">
          {action}
        </Link>
      </div>
    </section>
  );
}
