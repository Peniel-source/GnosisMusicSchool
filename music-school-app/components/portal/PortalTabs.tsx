"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { PortalTab } from "./PortalShell";

export default function PortalTabs({ tabs }: { tabs: PortalTab[] }) {
  const pathname = usePathname();
  const root = tabs[0]?.href;
  const nav = useRef<HTMLElement>(null);
  // On a phone the tabs run off the side: bring the open one into view.
  useEffect(() => {
    const box = nav.current, tab = box?.querySelector<HTMLElement>("[aria-current]");
    if (box && tab) box.scrollLeft = tab.offsetLeft - (box.clientWidth - tab.offsetWidth) / 2;
  }, [pathname]);
  return (
    <nav ref={nav} className="relative flex gap-1 overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden border-b border-border -mx-4 px-4 sm:mx-0 sm:px-0">
      {tabs.map((tab) => {
        const active = tab.href === root ? pathname === root : pathname.startsWith(tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={`whitespace-nowrap px-4 py-3 text-sm font-semibold border-b-2 -mb-px transition-colors ${
              active ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
