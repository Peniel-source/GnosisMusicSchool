"use client";

import { usePathname } from "next/navigation";

/**
 * Hides the public site's header and footer inside the student, instructor and admin portals,
 * which have their own top bar. With `rooms`, hides on the full-screen studio and gallery too.
 */
export default function HideInPortals({ children, rooms = false }: { children: React.ReactNode; rooms?: boolean }) {
  const pathname = usePathname() ?? "";
  if (/^\/(portal|teach|admin|preview)(\/|$)/.test(pathname)) return null;
  if (rooms && (pathname === "/studio" || pathname === "/gallery")) return null;
  return <>{children}</>;
}
