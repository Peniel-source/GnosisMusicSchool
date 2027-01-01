import { site } from "./site";

/**
 * What the super admin can change in Control room > Settings. These are the
 * starting values: anything not changed there keeps the value here.
 */
export const DEFAULT_SETTINGS = {
  fees: {
    /** In Ghana cedis. */
    intro: 50,
    once: 450,
    twice: 700,
    /** Shown beside the monthly fees for families abroad. "" hides it. */
    onceUsd: "$39.34",
    twiceUsd: "$61.19",
  },
  /** Minutes after midnight. null means closed. */
  hours: {
    weekdays: { open: 540, close: 1200 } as Day,
    saturday: { open: 600, close: 1080 } as Day,
    sunday: { open: 600, close: 1080 } as Day,
  },
  contact: {
    email: site.email as string,
    phones: site.phones.map((p) => p.display as string),
    address: site.address as string,
    social: { ...site.social } as Record<keyof typeof site.social, string>,
  },
  switches: {
    registrationOpen: true,
    bookingOpen: true,
    studentsCanTick: true,
    instructorsCanBook: true,
  },
};

export type Day = { open: number; close: number } | null;
export type Settings = typeof DEFAULT_SETTINGS;

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Saved values over the starting ones. Anything of the wrong kind is ignored. */
function merge<T>(base: T, saved: unknown): T {
  if (Array.isArray(base)) return Array.isArray(saved) ? (saved.filter((v) => typeof v === typeof base[0]) as T) : base;
  if (isObject(base)) {
    if (!isObject(saved)) return base;
    return Object.fromEntries(Object.entries(base).map(([k, v]) => [k, k in saved ? merge(v, saved[k]) : v])) as T;
  }
  return typeof saved === typeof base ? (saved as T) : base;
}

export function readSettings(saved: unknown): Settings {
  const s = merge(DEFAULT_SETTINGS, saved);
  const hours = isObject(saved) && isObject(saved.hours) ? saved.hours : {};
  for (const day of ["weekdays", "saturday", "sunday"] as const) if (hours[day] === null) s.hours = { ...s.hours, [day]: null };
  return s;
}

/** "026 541 0878" as "+233265410878", for tapping to call. */
export const phoneLink = (display: string) => `+${display.replace(/\D/g, "").replace(/^0(?=\d{9}$)/, "233")}`;

/** "9am – 8pm", or "Closed". */
export function hoursLabel(day: Day) {
  const clock = (m: number) => `${Math.floor(m / 60) % 12 || 12}${m % 60 ? `:${String(m % 60).padStart(2, "0")}` : ""}${m < 720 ? "am" : "pm"}`;
  return day ? `${clock(day.open)} – ${clock(day.close)}` : "Closed";
}

/** The week in as few lines as possible. */
export function openingHours({ hours }: Settings): { days: string; hours: string }[] {
  const sat = hoursLabel(hours.saturday), sun = hoursLabel(hours.sunday);
  return [
    { days: "Mon – Fri", hours: hoursLabel(hours.weekdays) },
    ...(sat === sun ? [{ days: "Sat – Sun", hours: sat }] : [{ days: "Saturday", hours: sat }, { days: "Sunday", hours: sun }]),
  ];
}
