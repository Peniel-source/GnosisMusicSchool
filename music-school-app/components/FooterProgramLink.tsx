"use client";

import Link from "next/link";

/** Fired when a footer programme link is clicked while already on the homepage. */
export const PROGRAM_EVENT = "gnosis:program";

/**
 * Links to one programme tab on the homepage, e.g. /#program-teens.
 * Next.js doesn't fire `hashchange` for same-page links, so this also tells
 * the homepage which tab to open.
 */
export default function FooterProgramLink({
  program,
  className,
  children,
}: {
  program: string;
  className?: string;
  children: React.ReactNode;
}) {
  const hash = `#program-${program}`;
  return (
    <Link
      href={`/${hash}`}
      className={className}
      onClick={() => window.dispatchEvent(new CustomEvent(PROGRAM_EVENT, { detail: hash }))}
    >
      {children}
    </Link>
  );
}
