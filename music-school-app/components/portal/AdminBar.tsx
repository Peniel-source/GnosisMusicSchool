import Link from "next/link";
import Image from "next/image";
import { ExternalLink } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";

/** Slim top bar for the admin portal, used instead of the public site header. */
export default function AdminBar() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
        <Link href="/admin" className="flex items-center gap-2 shrink-0">
          <span className="w-8 h-8 rounded-full overflow-hidden shrink-0">
            <Image quality={90} src="/favicon.ico" alt="Gnosis Music School" width={32} height={32} className="object-cover w-full h-full" />
          </span>
          <span className="font-heading font-bold text-sm text-foreground">
            Gnosis <span className="text-primary">Admin</span>
          </span>
        </Link>
        <div className="flex items-center gap-2">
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
