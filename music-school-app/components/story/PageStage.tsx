import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import AntigravityTextReveal from "../AntigravityTextReveal";
import type { StringsShape } from "@/lib/strings/shape";
import StringsBand from "./StringsBand";

/** The dark opening every page shares: a big line of text in front of the live strings. */
export default function PageStage({
  title,
  lead,
  shape = "wave",
  back,
  children,
}: {
  title: string;
  lead?: React.ReactNode;
  shape?: StringsShape;
  back?: { href: string; label: string };
  children?: React.ReactNode;
}) {
  return (
    <header data-stage className="stage relative isolate overflow-hidden">
      <StringsBand shape={shape} at={-0.78} className="-z-20" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_60%_75%_at_22%_55%,var(--background)_25%,transparent)] opacity-80" />
      <div className="mx-auto flex min-h-[min(66svh,40rem)] max-w-7xl flex-col justify-center px-4 pt-32 pb-20 sm:px-6 lg:px-8 lg:pt-36 lg:pb-24">
        {back && (
          <Link href={back.href} className="mb-8 inline-flex items-center gap-2 self-start text-sm font-medium text-foreground/75 transition-colors hover:text-foreground">
            <ArrowLeft className="h-4 w-4" /> {back.label}
          </Link>
        )}
        <h1 className="max-w-[15ch] font-heading text-[clamp(2.7rem,min(7vw,13svh),6.5rem)] leading-[0.97] font-semibold tracking-[-0.035em] text-balance text-foreground">
          <AntigravityTextReveal text={title} />
        </h1>
        {lead && <p className="mt-6 max-w-[52ch] text-lg leading-relaxed text-foreground/80">{lead}</p>}
        {children && <div className="mt-8">{children}</div>}
      </div>
    </header>
  );
}
