"use client";

import { useSyncExternalStore } from "react";
import { todayInGhana } from "@/lib/events";

const BUILD_DATE = process.env.BUILD_DATE ?? todayInGhana();
const subscribe = () => () => {};

/**
 * Today's date ("YYYY-MM-DD", Ghana time) for splitting upcoming and past
 * events. Pages are built ahead of time, so the static HTML uses the build
 * date, and the browser then switches to the visitor's real date. That keeps
 * events right even if nobody redeploys for months.
 */
export function useToday() {
  return useSyncExternalStore(subscribe, () => todayInGhana(), () => BUILD_DATE);
}
