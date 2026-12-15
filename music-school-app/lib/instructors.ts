/**
 * The school's instructors.
 *
 * Once the portal is set up (see supabase/SETUP.md), instructors are edited in
 * Admin > Instructors and stored in Supabase; the site reads them through
 * getInstructors() in lib/instructors-server.ts. The list below is the
 * built-in fallback, used until then (and as the starting data in
 * supabase/instructors.sql).
 */

/** Instruments a visitor can book a trial lesson for. */
export const BOOKABLE_INSTRUMENTS = [
  "Piano",
  "Vocals",
  "Guitar",
  "Bass Guitar",
  "Drums",
  "Saxophone",
] as const;

export type BookableInstrument = (typeof BOOKABLE_INSTRUMENTS)[number];

export interface Instructor {
  slug: string;
  name: string;
  /** Short name used on buttons, e.g. "Book a trial with Dr. Elisha". */
  shortName: string;
  role: string;
  /** Display label for what they teach, e.g. "Piano & Voicing". */
  instrument: string;
  /** Instruments this instructor can take a trial lesson for. */
  teaches: BookableInstrument[];
  /** Roadmap slugs (see lib/roadmap.ts) linked from their profile. */
  roadmaps: { label: string; slug: string }[];
  /** Portrait used on the homepage slider and profile page. */
  image: string;
  objectPosition?: string;
  /** Photo used on the About page cards. */
  cardImage: string;
  bio: string;
  tags: string[];
}

export const fallbackInstructors: Instructor[] = [
  {
    slug: "elisha-opoku-adams",
    name: "Dr. Elisha Opoku Adams",
    shortName: "Dr. Elisha",
    role: "Founder & CEO · Principal Instructor",
    instrument: "Piano & Voicing",
    teaches: ["Piano", "Vocals"],
    roadmaps: [
      { label: "Piano", slug: "piano" },
      { label: "Voicing", slug: "voicing" },
    ],
    image: "/ceo1-img1.jpeg",
    objectPosition: "50% 18%",
    cardImage: "/ceo2-img.jpeg",
    bio: "With over 15 years of live performance and music education experience, Dr. Elisha holds a PhD and ThD from Immanuel Bible Institute & Seminary, Brooklyn USA. He is ABRSM Grade 5 certified and teaches piano from beginner to advanced — preparing students for ABRSM exams with deep expertise in music theory, ear training, harmonization, and timing.",
    tags: ["ABRSM Grade 5", "15+ Years", "Piano · Voicing"],
  },
  {
    slug: "benjamin-camara-williams",
    name: "Mr. Benjamin Bill Camara-Williams",
    shortName: "Benjamin",
    role: "Bass Guitar & Voicing Instructor",
    instrument: "Bass Guitar & Voicing",
    teaches: ["Bass Guitar", "Vocals"],
    roadmaps: [
      { label: "Bass Guitar", slug: "bass-guitar" },
      { label: "Voicing", slug: "voicing" },
    ],
    image: "/bass4-inst.jpeg",
    objectPosition: "58% 30%",
    cardImage: "/bass-instructor.jpeg",
    bio: "Born in Liberia and raised in Ghana's vibrant musical culture, Benjamin brings over two decades of experience as a Bassist, Music Producer, Songwriter, Music Director, and Studio Engineer. His teaching blends academic precision with musical soul, moving students beyond 'playing by ear' across Jazz, Pop, Reggae, and traditional styles.",
    tags: ["20+ Years", "Bass · Voicing", "Producer & Songwriter"],
  },
  {
    slug: "moses-jonathan",
    name: "Mr. Moses Jonathan - M. J.",
    shortName: "M. J.",
    role: "Lead Guitar Instructor",
    instrument: "Lead Guitar",
    teaches: ["Guitar"],
    roadmaps: [{ label: "Lead Guitar", slug: "lead-guitar" }],
    image: "/guitar-instructor.jpeg",
    objectPosition: "50% 25%",
    cardImage: "/guitar-instructor.jpeg",
    bio: "Raised in Nigeria with over 10 years as a recording and performing musician, Mr. M.J is a singer, songwriter, and creative collaborator. His experience across gospel, afrobeats, rock, jazz, blues, pop, reggae, and highlife creates a dynamic, supportive learning environment. He believes music is a powerful tool for communicating and connecting cultures.",
    tags: ["10+ Years", "Lead Guitar", "Multi-Genre"],
  },
  {
    slug: "kojo-branham",
    name: "Mr. Kojo Branham",
    shortName: "Mr. Branham",
    role: "Drums Instructor",
    instrument: "Drums",
    teaches: ["Drums"],
    roadmaps: [{ label: "Drums", slug: "drums" }],
    image: "/instructor-img2.jpeg",
    objectPosition: "54% 20%",
    cardImage: "/instructor-imgg.jpeg",
    bio: "A skilled drummer with deep experience in live performance and music education. Mr. Branham brings dedication and rhythmic mastery to every session, helping students develop coordination, timing, and a strong sense of groove — from complete beginners through to advanced players.",
    tags: ["Live Performer", "Drums", "All Levels"],
  },
  {
    slug: "mattex-dee",
    name: "Mr. Mattex Dee",
    shortName: "Mr. Mattex",
    role: "Saxophone Instructor",
    instrument: "Saxophone",
    teaches: ["Saxophone"],
    roadmaps: [{ label: "Saxophone", slug: "saxophone" }],
    // No photo of Mr. Mattex yet. Replace both with his portrait when we have one.
    image: "/instructor-photo-coming.jpeg",
    cardImage: "/instructor-photo-coming.jpeg",
    bio: "Mr. Mattex Dee is Gnosis's resident saxophone specialist, bringing passion and technical expertise to every lesson. He guides students through breath control, tone development, and musical expression — covering a range of styles to nurture well-rounded saxophonists.",
    tags: ["Saxophone", "Breath & Tone", "Multi-Style"],
  },
  {
    slug: "savior-tunyo",
    name: "Mr. Savior Tunyo",
    shortName: "Mr. Tunyo",
    role: "Voicing Instructor",
    instrument: "Voicing",
    teaches: ["Vocals"],
    roadmaps: [{ label: "Voicing", slug: "voicing" }],
    image: "/voice-img.jpeg",
    objectPosition: "50% 30%",
    cardImage: "/voice-img.jpeg",
    bio: "A dedicated vocal instructor who helps students discover and develop their natural voice. Mr. Tunyo nurtures confidence, range, and expressiveness in students across all age groups and experience levels.",
    tags: ["Voicing", "All Ages", "Stage Confidence"],
  },
  {
    slug: "elijah-opoku",
    name: "Mr. Elijah Opoku",
    shortName: "Mr. Elijah",
    role: "Piano Instructor",
    instrument: "Piano",
    teaches: ["Piano"],
    roadmaps: [{ label: "Piano", slug: "piano" }],
    image: "/piano2-inst.jpeg",
    objectPosition: "50% 20%",
    cardImage: "/piano2-inst.jpeg",
    bio: "An experienced piano instructor at Gnosis, dedicated to developing strong foundational technique and musical understanding. His patient, structured approach ensures consistent progress from the very first lesson.",
    tags: ["Piano", "Foundational", "All Levels"],
  },
  {
    slug: "matthew-odamptten",
    name: "Mr. Matthew Odamptten",
    shortName: "Mr. Matthew",
    role: "Piano Instructor",
    instrument: "Piano",
    teaches: ["Piano"],
    roadmaps: [{ label: "Piano", slug: "piano" }],
    image: "/piano-inst.jpeg",
    objectPosition: "61% 40%",
    cardImage: "/piano-inst.jpeg",
    bio: "Mr. Matthew Odamptten covers scales, theory, repertoire, and sight-reading — helping students at every level grow into confident, well-rounded pianists through an enthusiastic and methodical teaching style.",
    tags: ["Piano", "Theory & Repertoire", "Sight-Reading"],
  },
];

export function findInstructor(list: Instructor[], slug: string): Instructor | undefined {
  return list.find((i) => i.slug === slug);
}

export function instructorsFor(list: Instructor[], instrument: BookableInstrument | ""): Instructor[] {
  if (!instrument) return list;
  return list.filter((i) => i.teaches.includes(instrument));
}

export function isBookableInstrument(value: string | null | undefined): value is BookableInstrument {
  return !!value && (BOOKABLE_INSTRUMENTS as readonly string[]).includes(value);
}

/** Lesson time windows offered on the booking form. */
export const TIME_WINDOWS = [
  { value: "Morning (9am – 12pm)", label: "Morning", hint: "9am – 12pm" },
  { value: "Afternoon (12pm – 3pm)", label: "Afternoon", hint: "12pm – 3pm" },
  { value: "After school (3pm – 6pm)", label: "After school", hint: "3pm – 6pm" },
  { value: "Evening (6pm – 8pm)", label: "Evening", hint: "6pm – 8pm" },
] as const;
