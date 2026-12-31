import type { ReactNode } from "react";
import PageStage from "./story/PageStage";

export type LegalSection = { id: string; title: string; body: ReactNode };

/** Shared layout for the Privacy Policy and Terms pages. */
export default function LegalPage({
  title,
  updated,
  intro,
  sections,
}: {
  title: string;
  updated: string;
  intro: ReactNode;
  sections: LegalSection[];
}) {
  return (
    <>
    <PageStage title={title} lead={`Last updated ${updated}`} shape="string" />
    <div className="paper bg-background pt-16 pb-20 px-4">
      <article className="max-w-3xl mx-auto">
        <div className="mb-10 text-lg text-muted-foreground leading-relaxed space-y-3">{intro}</div>

        <nav aria-label="On this page" className="mb-12 rounded-2xl border border-border bg-surface p-5">
          <p className="text-sm font-semibold text-foreground mb-3">On this page</p>
          <ol className="grid sm:grid-cols-2 gap-x-6 gap-y-1.5 text-sm list-decimal list-inside">
            {sections.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="text-foreground/80 hover:text-primary transition-colors">
                  {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="space-y-10">
          {sections.map((s, i) => (
            <section key={s.id} id={s.id} className="scroll-mt-28">
              <h2 className="font-heading font-bold text-2xl text-foreground mb-3">
                {i + 1}. {s.title}
              </h2>
              <div className="legal-body text-muted-foreground leading-relaxed space-y-3">{s.body}</div>
            </section>
          ))}
        </div>
      </article>
    </div>
    </>
  );
}
