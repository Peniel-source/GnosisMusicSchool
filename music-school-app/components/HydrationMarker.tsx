"use client";

import { useEffect } from "react";

// Adds "hydrated" to <html> once the page's scripts are running.
// globals.css uses it to switch off the no-JavaScript reveal fallback.
export default function HydrationMarker() {
  useEffect(() => {
    document.documentElement.classList.add("hydrated");
  }, []);
  return null;
}
