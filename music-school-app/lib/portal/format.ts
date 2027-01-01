const TZ = "Africa/Accra";

export function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: TZ,
  });
}

export function formatDateTime(value: string) {
  return new Date(value).toLocaleString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: TZ,
  });
}

/** "2026-12-14" for today in Ghana. */
export function todayInGhana() {
  return new Date().toLocaleDateString("en-CA", { timeZone: TZ });
}

/** Turns a datetime-local value (Ghana time = UTC, no DST) into an ISO string. */
export function ghanaLocalToIso(local: string) {
  return new Date(`${local}:00Z`).toISOString();
}

/** The date n days ago in Ghana, as "YYYY-MM-DD". */
export function daysAgoInGhana(n: number) {
  return new Date(Date.now() - n * 86400000).toLocaleDateString("en-CA", { timeZone: TZ });
}

/** 9 * 60 + 30 as "9:30am". */
export function formatClock(minutes: number) {
  const m = minutes % 60;
  return `${Math.floor(minutes / 60) % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""}${minutes % 1440 < 720 ? "am" : "pm"}`;
}

/** "9am to 12pm" */
export const formatSlot = (s: { starts: number; ends: number }) => `${formatClock(s.starts)} to ${formatClock(s.ends)}`;

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** An ISO time as the value of a datetime-local input, in Ghana time. */
export const isoToGhanaLocal = (iso: string) => new Date(iso).toISOString().slice(0, 16);
