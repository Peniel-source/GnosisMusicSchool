import type { InstructorRow } from "@/lib/instructors-server";
import { SUPABASE_URL } from "./config";

/** What an instructor may suggest changing on their public profile. */
export const EDITABLE = { bio: "Bio", tags: "Highlights", image: "Photo", image_position: "Photo position" } as const;
export type ProfileChanges = Partial<Pick<InstructorRow, keyof typeof EDITABLE>>;

export interface ProfileEdit {
  instructor: string;
  changes: ProfileChanges;
  submitted_at: string;
  declined: string | null;
}

const PHOTO_PREFIX = `${SUPABASE_URL}/storage/v1/object/public/instructor-photos/`;

/** A site photo ("/ceo-img.jpeg") or one uploaded to our Supabase bucket. */
export const validPhoto = (value: string) => /^\/[\w\-./]+\.(jpe?g|png|webp|avif)$/i.test(value) || value.startsWith(PHOTO_PREFIX);
export const photoPosition = (value: string) => (/^\d{1,3}(\.\d+)?% \d{1,3}(\.\d+)?%$/.test(value) ? value : "50% 25%");
export const splitTags = (value: string) => value.slice(0, 300).split(",").map((t) => t.trim()).filter(Boolean).slice(0, 6);

/** Only what is different from the profile as it is now. */
export function readProfileChanges(formData: FormData, current: InstructorRow): { changes: ProfileChanges } | { error: string } {
  const text = (name: string, max: number) => String(formData.get(name) ?? "").trim().replace(/\r\n/g, "\n").slice(0, max);
  const image = text("image", 500);
  if (!validPhoto(image)) return { error: "That photo isn't valid. Upload it again." };
  const wanted = { bio: text("bio", 3000), tags: splitTags(text("tags", 300)), image, image_position: photoPosition(text("image_position", 20)) };
  return { changes: Object.fromEntries(Object.entries(wanted).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(current[k as keyof InstructorRow]))) };
}

/** Checks a saved suggestion again before it goes on the website: it came from the instructor's browser. */
export function safeChanges(saved: unknown): ProfileChanges {
  const c = (typeof saved === "object" && saved !== null ? saved : {}) as Record<string, unknown>;
  return {
    ...(typeof c.bio === "string" && { bio: c.bio.slice(0, 3000) }),
    ...(Array.isArray(c.tags) && { tags: splitTags(c.tags.filter((t) => typeof t === "string").join(",")) }),
    ...(typeof c.image === "string" && validPhoto(c.image) && { image: c.image }),
    ...(typeof c.image_position === "string" && { image_position: photoPosition(c.image_position) }),
  };
}
