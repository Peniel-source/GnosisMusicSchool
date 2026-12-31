import Link from "next/link";

/** Links to one programme panel on the homepage, e.g. /#program-teens. */
export default function FooterProgramLink({ program, className, children }: { program: string; className?: string; children: React.ReactNode }) {
  return (
    <Link href={`/#program-${program}`} className={className}>
      {children}
    </Link>
  );
}
