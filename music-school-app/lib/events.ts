/**
 * The school's events, in one place. The Events page (/events), each event's
 * own page (/events/[slug]) and the homepage "Events" section all read from
 * this list.
 *
 * ─── HOW TO ADD AN EVENT ────────────────────────────────────────────────
 * 1. Copy the TEMPLATE block at the bottom of this file and paste it into
 *    the `events` list (the order doesn't matter, the site sorts by date).
 * 2. Fill in the fields. `slug` becomes the web address
 *    (e.g. "carol-service-2026" → /events/carol-service-2026), so keep it
 *    lowercase with dashes and make it unique.
 * 3. `date` is the day of the event as "YYYY-MM-DD". Once that day has
 *    passed, the event moves to "Past events" by itself and its RSVP form
 *    closes. Nothing else needs changing.
 * 4. Commit and push. Netlify rebuilds the site in a few minutes.
 *
 * RSVPs arrive in the Netlify dashboard under Forms → "event-rsvp", with the
 * event's name on each one.
 * ─────────────────────────────────────────────────────────────────────────
 */

/** A photo in an event's gallery. Width and height are the file's real size. */
export interface EventPhoto {
  src: string;
  width: number;
  height: number;
  /** What the photo shows, for screen readers. Never a child's name. */
  alt: string;
}

export interface SchoolEvent {
  /** Web address of the event page: /events/<slug>. Lowercase, dashes, unique. */
  slug: string;
  title: string;
  /** Short label on the card, e.g. "Recital", "Workshop", "Annual Performance". */
  type: string;
  /**
   * Day of the event, "YYYY-MM-DD". Decides whether it shows as upcoming or
   * past. Leave out only for `ongoing` events.
   */
  date?: string;
  /** Last day, "YYYY-MM-DD", for events that run over several days. */
  endDate?: string;
  /**
   * Shown instead of the full date, e.g. "June 2025" when the exact day
   * isn't announced yet. `date` still decides upcoming vs past.
   */
  dateLabel?: string;
  /** e.g. "4:00pm – 7:00pm". */
  time?: string;
  /**
   * For things that happen regularly rather than on one day, e.g.
   * "Throughout the year". These are always listed and never become past.
   */
  ongoing?: string;
  /** Leave out until the venue is confirmed. */
  location?: string;
  /** One or two sentences for the card. */
  description: string;
  /** Optional longer text for the event's own page. One string per paragraph. */
  details?: string[];
  /** Photo in /public, e.g. "/instrument-piano.jpeg". */
  image?: string;
  /** Photos from the event, shown as a gallery on its own page. */
  gallery?: EventPhoto[];
  /** Entry price, e.g. "Free" or "GH₵20". */
  price?: string;
  /** Set to false to hide the RSVP form (e.g. students-only events). */
  rsvp?: boolean;
}

export const DEFAULT_EVENT_IMAGE = "/instrument-piano.jpeg";

export const events: SchoolEvent[] = [
  {
    slug: "carol-service-2026",
    title: "Children in Worship & Carol Service",
    type: "Annual Performance",
    date: "2026-12-20",
    dateLabel: "December 2026",
    description:
      "Our students sang, danced and played for family and friends at the 2026 carol service.",
    image: "/gallery/carol-service-2026/trophy.jpeg",
    gallery: [
      { src: "/gallery/carol-service-2026/trophy.jpeg", width: 2048, height: 1365, alt: "Students in party masks lifting a trophy together" },
      { src: "/gallery/carol-service-2026/singing-blue-mic.jpeg", width: 1365, height: 2048, alt: "A young student singing into a microphone with the choir behind" },
      { src: "/gallery/carol-service-2026/keyboards-duo.jpeg", width: 2048, height: 1365, alt: "Two students playing keyboards on stage" },
      { src: "/gallery/carol-service-2026/cheering.jpeg", width: 2048, height: 1365, alt: "Students cheering on stage" },
      { src: "/gallery/carol-service-2026/dance.jpeg", width: 2048, height: 1365, alt: "Students dancing on stage" },
      { src: "/gallery/carol-service-2026/keyboardist.jpeg", width: 1365, height: 2048, alt: "A keyboard player accompanying the service" },
      { src: "/gallery/carol-service-2026/choir-solo.jpeg", width: 2048, height: 1365, alt: "A student leading a song with the choir" },
      { src: "/gallery/carol-service-2026/singing-orange-mic.jpeg", width: 1624, height: 2048, alt: "A student in a green Gnosis shirt singing" },
      { src: "/gallery/carol-service-2026/trio-singing.jpeg", width: 2048, height: 1365, alt: "Three students singing in front of the drums" },
      { src: "/gallery/carol-service-2026/dance-boys.jpeg", width: 2048, height: 1365, alt: "Students dancing in front of the Children in Worship banner" },
      { src: "/gallery/carol-service-2026/solo-singer.jpeg", width: 1619, height: 2048, alt: "A student singing a solo with the keyboards behind" },
      { src: "/gallery/carol-service-2026/keyboard-trio.jpeg", width: 2048, height: 1404, alt: "Three students playing keyboards side by side" },
      { src: "/gallery/carol-service-2026/students-watching.jpeg", width: 2048, height: 1365, alt: "Gnosis students watching the performances" },
      { src: "/gallery/carol-service-2026/hands-up.jpeg", width: 2048, height: 1365, alt: "Students with their hands raised at the end of the night" },
    ],
  },
  {
    slug: "children-in-worship-2025",
    title: "Children in Worship",
    type: "Annual Performance",
    date: "2025-06-30",
    dateLabel: "June 2025",
    location: "Gnosis Music School, Teshie",
    description:
      "Our beloved annual showcase where students exhibit the skills they have developed — a celebration of musical growth, faith, and community.",
    image: "/program-kids.jpeg",
  },
  {
    slug: "carol-service-2025",
    title: "Carol Service",
    type: "Annual Performance",
    date: "2025-12-31",
    dateLabel: "December 2025",
    location: "Gnosis Music School, Teshie",
    description:
      "A beautiful year-end celebration where students from all classes come together to perform carols and seasonal pieces for family and the wider community.",
    image: "/hero-bg.jpeg",
  },
  {
    slug: "periodic-workshops",
    title: "Periodic Workshops",
    type: "Workshop",
    ongoing: "Throughout the year",
    location: "Gnosis Music School, Teshie",
    description:
      "Students have the opportunity to interact and learn alongside experienced musicians in our regular workshops — gaining real-world insight and inspiration.",
    details: [
      "Workshop dates are announced a few weeks ahead. Leave your details below and we'll call or WhatsApp you when the next one is scheduled.",
    ],
    image: "/instrument-piano.jpeg",
  },

  /* ─── TEMPLATE: copy this block (without the comment markers) ─────────
  {
    slug: "end-of-term-recital-2027",
    title: "End of Term Recital",
    type: "Recital",
    date: "2027-03-27",
    time: "3:00pm – 6:00pm",
    location: "Gnosis Music School, Teshie",
    description: "One or two sentences that appear on the card.",
    details: [
      "Optional first paragraph for the event page.",
      "Optional second paragraph.",
    ],
    image: "/instrument-piano.jpeg",
    price: "Free",
  },
  ─────────────────────────────────────────────────────────────────────── */
];

/* ── helpers ─────────────────────────────────────────────────────────── */

export function getEvent(slug: string) {
  return events.find((e) => e.slug === slug);
}

/** Today's date in Ghana (GMT, no daylight saving) as "YYYY-MM-DD". */
export function todayInGhana(now: Date = new Date()) {
  return now.toISOString().slice(0, 10);
}

/** True once the event's last day is over. Ongoing events never end. */
export function isPast(event: SchoolEvent, today: string) {
  if (event.ongoing || !event.date) return false;
  return (event.endDate ?? event.date) < today;
}

export function splitEvents(today: string) {
  const dated = events.filter((e) => e.date && !e.ongoing);
  const upcoming = dated
    .filter((e) => !isPast(e, today))
    .sort((a, b) => a.date!.localeCompare(b.date!));
  const past = dated
    .filter((e) => isPast(e, today))
    .sort((a, b) => b.date!.localeCompare(a.date!));
  const ongoing = events.filter((e) => e.ongoing);
  return { upcoming, ongoing, past };
}

function formatDay(value: string, opts: Intl.DateTimeFormatOptions) {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", { timeZone: "UTC", ...opts });
}

/** Human date for cards, e.g. "Sat 27 March 2027" or "June 2025". */
export function eventDateText(event: SchoolEvent) {
  if (event.ongoing) return event.ongoing;
  if (event.dateLabel) return event.dateLabel;
  if (!event.date) return "Date to be announced";
  const full: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "long", year: "numeric" };
  if (event.endDate && event.endDate !== event.date) {
    return `${formatDay(event.date, { day: "numeric", month: "short" })} – ${formatDay(event.endDate, full)}`;
  }
  return formatDay(event.date, full);
}

export function canRsvp(event: SchoolEvent, today: string) {
  return event.rsvp !== false && !isPast(event, today);
}
