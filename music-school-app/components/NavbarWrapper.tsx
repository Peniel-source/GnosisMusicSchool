"use client";

import { usePathname } from "next/navigation";
import Navbar from "./Navbar";

export default function NavbarWrapper() {
  const pathname = usePathname();
  
  // Hide main navbar on admin, portal and roadmap pages
  if (pathname.startsWith("/admin") || pathname.startsWith("/portal") || pathname.startsWith("/roadmap/")) {
    return null;
  }
  
  return <Navbar />;
}
