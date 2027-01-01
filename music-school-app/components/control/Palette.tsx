"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

const OPEN = "gnosis-find";
export const openPalette = () => window.dispatchEvent(new Event(OPEN));

const places = [
  { name: "Schedule lessons and mark attendance", detail: "Page", href: "/admin/lessons" },
  { name: "Add a student", detail: "Page", href: "/admin/students#add" },
  { name: "Post an announcement", detail: "Page", href: "/admin/announcements" },
  { name: "Website forms", detail: "Page", href: "/admin/forms" },
  { name: "Instructors", detail: "Page", href: "/admin/instructors" },
  { name: "All students", detail: "Page", href: "/admin/students" },
  { name: "Access: who can sign in, and handing students over", detail: "Page", href: "/admin/access" },
  { name: "Settings: fees, hours, contact details", detail: "Page", href: "/admin/settings" },
  { name: "Activity: who changed what", detail: "Page", href: "/admin/activity" },
];

/** Ctrl K: jump to any student or page. */
export default function Palette({ students }: { students: { id: string; name: string; detail: string }[] }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [at, setAt] = useState(0);

  useEffect(() => {
    const open = () => {
      setQuery("");
      setAt(0);
      if (!dialog.current?.open) dialog.current?.showModal();
    };
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        open();
      }
    };
    window.addEventListener(OPEN, open);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener(OPEN, open);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const wanted = query.trim().toLowerCase();
  const people = students.map((s) => ({ name: s.name, detail: s.detail || "Student", href: `/admin/students/${s.id}` }));
  const found = (wanted ? [...people, ...places] : [...places, ...people]).filter((x) => `${x.name} ${x.detail}`.toLowerCase().includes(wanted)).slice(0, 8);
  const go = (href: string) => {
    dialog.current?.close();
    router.push(href);
  };

  return (
    <dialog ref={dialog} aria-label="Find a student or page" onClick={(e) => e.target === dialog.current && dialog.current.close()} className="palette mx-auto mt-[14vh] w-[min(36rem,92vw)] overflow-hidden rounded-2xl border border-border bg-background p-0 text-foreground">
      <div className="flex items-center gap-3 border-b border-border px-5">
        <Search className="h-5 w-5 shrink-0 text-primary" />
        <input
          autoFocus
          role="combobox"
          aria-expanded
          aria-controls="find-results"
          aria-activedescendant={found[at] ? `find-${at}` : undefined}
          aria-label="Find a student or page"
          placeholder="Find a student or page"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setAt(0); }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              setAt((n) => (n + (e.key === "ArrowDown" ? 1 : -1) + found.length) % Math.max(1, found.length));
            }
            if (e.key === "Enter" && found[at]) go(found[at].href);
          }}
          className="w-full bg-transparent py-5 text-lg outline-none placeholder:text-muted-foreground"
        />
      </div>
      <ul id="find-results" role="listbox" aria-label="Results" className="max-h-[50vh] overflow-y-auto p-2">
        {found.map((x, i) => (
          <li key={x.href + x.name} id={`find-${i}`} role="option" aria-selected={i === at} onPointerMove={() => setAt(i)} onClick={() => go(x.href)} className={cn("flex cursor-pointer items-baseline justify-between gap-4 rounded-xl px-4 py-3", i === at && "bg-primary text-primary-foreground")}>
            <span className="font-medium">{x.name}</span><span className="truncate text-sm opacity-80">{x.detail}</span>
          </li>
        ))}
        {!found.length && <li className="px-4 py-6 text-muted-foreground">No student or page matches “{query}”.</li>}
      </ul>
    </dialog>
  );
}
