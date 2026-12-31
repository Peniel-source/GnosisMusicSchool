"use client";

import { usePathname } from "next/navigation";

/**
 * Hides the public site's header and footer inside the admin portal, which has its own top bar.
 * With `rooms`, hides on the full-screen studio and gallery too.
 */
export default function HideOnAdmin({ children, rooms = false }: { children: React.ReactNode; rooms?: boolean }) {
  const pathname = usePathname();
  if (pathname === "/admin" || pathname === "/preview/admin" || pathname?.startsWith("/admin/")) return null;
  if (rooms && (pathname === "/studio" || pathname === "/gallery")) return null;
  return <>{children}</>;
}
