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
