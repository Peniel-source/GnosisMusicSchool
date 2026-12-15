import { cache } from "react";
import { createClient } from "@supabase/supabase-js";
import { BOOKABLE_INSTRUMENTS, fallbackInstructors, type BookableInstrument, type Instructor } from "./instructors";
import { slugToRoadmap } from "./roadmap";
import { SUPABASE_ANON_KEY, SUPABASE_URL, portalEnabled } from "./portal/config";

/** Cache tag for instructor data; admin saves call updateTag(INSTRUCTORS_TAG). */
export const INSTRUCTORS_TAG = "instructors";

/** A row of the Supabase `instructors` table. */
export interface InstructorRow {
  slug: string;
  name: string;
  short_name: string;
  role: string;
  instrument: string;
  teaches: string[];
  roadmaps: string[];
  image: string;
  image_position: string;
  card_image: string;
  bio: string;
  tags: string[];
  sort_order: number;
  visible: boolean;
  updated_at: string;
}

export function rowToInstructor(row: InstructorRow): Instructor {
  return {
    slug: row.slug,
    name: row.name,
    shortName: row.short_name || row.name,
    role: row.role,
    instrument: row.instrument,
    teaches: row.teaches.filter((t): t is BookableInstrument => (BOOKABLE_INSTRUMENTS as readonly string[]).includes(t)),
    roadmaps: row.roadmaps
      .map((slug) => ({ slug, label: slugToRoadmap(slug)?.instrument ?? "" }))
      .filter((r) => r.label),
    image: row.image,
    objectPosition: row.image_position,
    cardImage: row.card_image || row.image,
    bio: row.bio,
    tags: row.tags,
  };
}

/**
 * Visible instructors for the public site, in display order. Cached and
 * refreshed when an admin saves. Falls back to the built-in list while the
 * portal is off, the instructors table hasn't been created, or it is empty.
 */
export const getInstructors = cache(async (): Promise<Instructor[]> => {
  if (!portalEnabled) return fallbackInstructors;
  try {
    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => fetch(input, { ...init, next: { revalidate: 3600, tags: [INSTRUCTORS_TAG] } }),
      },
    });
    const { data, error } = await supabase
      .from("instructors")
      .select("*")
      .eq("visible", true)
      .order("sort_order")
      .order("name");
    if (error || !data || data.length === 0) return fallbackInstructors;
    return (data as InstructorRow[]).map(rowToInstructor);
  } catch {
    return fallbackInstructors;
  }
});
