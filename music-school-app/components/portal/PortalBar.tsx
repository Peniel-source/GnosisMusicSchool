import Link from "next/link";
import Image from "next/image";
import { ExternalLink } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";

/** Slim top bar for every portal, used instead of the public site header. `over` lays it on a dark stage. */
export default function PortalBar({ area, home, switchTo, over = false }: { area: string; home: string; switchTo?: { href: string; label: string }; over?: boolean }) {
  return (
    <header className={over ? "stage absolute inset-x-0 top-0 z-40 bg-transparent!" : "sticky top-0 z-40 border-b border-border bg-background"}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
        <Link href={home} className="flex items-center gap-2 shrink-0">
          <span className="w-8 h-8 rounded-full overflow-hidden shrink-0">
            <Image quality={90} src="/favicon.ico" alt="Gnosis Music School" width={32} height={32} priority className="object-cover w-full h-full" />
          </span>
          <span className="font-heading font-bold text-sm text-foreground">
            Gnosis <span className="text-primary">{area}</span>
          </span>
        </Link>
        <div className="flex items-center gap-2">
          {switchTo && <Link href={switchTo.href} className="rounded-full border border-border px-3.5 py-1.5 text-sm font-medium transition-colors hover:border-primary hover:text-primary">{switchTo.label}</Link>}
          <Link
            href="/"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            View website
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
