"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/portal/auth";
import { SUPABASE_URL } from "@/lib/portal/config";
import { BOOKABLE_INSTRUMENTS } from "@/lib/instructors";
import { INSTRUCTORS_TAG } from "@/lib/instructors-server";
import { allRoadmapSlugs } from "@/lib/roadmap";

export type FormState = { error: string | null; ok?: string };

const PHOTO_PREFIX = `${SUPABASE_URL}/storage/v1/object/public/instructor-photos/`;

function text(formData: FormData, name: string, max = 300) {
  return String(formData.get(name) ?? "").trim().slice(0, max);
}

/** A site photo ("/ceo-img.jpeg") or one uploaded to our Supabase bucket. */
function photo(value: string) {
  if (/^\/[\w\-./]+\.(jpe?g|png|webp|avif)$/i.test(value)) return value;
  if (value.startsWith(PHOTO_PREFIX)) return value;
  return null;
}

function position(value: string) {
  return /^\d{1,3}(\.\d+)?% \d{1,3}(\.\d+)?%$/.test(value) ? value : "50% 25%";
}

function slugify(name: string) {
  return name
    .toLowerCase()
    .replace(/^(dr|mr|mrs|ms|miss|prof)\.?\s+/, "")
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}

/** Make the public pages show the change straight away. */
function publish() {
  updateTag(INSTRUCTORS_TAG);
  revalidatePath("/", "layout");
}

export async function createInstructor(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const name = text(formData, "name", 120);
  if (!name) return { error: "Enter the instructor's name." };
  const slug = slugify(name);
  if (!slug) return { error: "That name needs at least one letter or number." };

  const { data: last } = await supabase.from("instructors").select("sort_order").order("sort_order", { ascending: false }).limit(1);
  const { error } = await supabase.from("instructors").insert({
    slug,
    name,
    short_name: name,
    sort_order: (last?.[0]?.sort_order ?? 0) + 10,
    visible: false, // stays hidden until the profile is filled in
  });
  if (error) {
    return { error: error.code === "23505" ? "An instructor with that name already exists." : error.message };
  }
  redirect(`/admin/instructors/${slug}?new=1`);
}

export async function updateInstructor(slug: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const name = text(formData, "name", 120);
  if (!name) return { error: "The name can't be empty." };
  const image = photo(text(formData, "image", 500));
  const cardImage = text(formData, "card_image", 500);
  if (!image) return { error: "Add a portrait photo." };
  if (cardImage && !photo(cardImage)) return { error: "That About page photo isn't valid. Upload it again." };

  const bookable = new Set<string>(BOOKABLE_INSTRUMENTS);
  const roadmapSlugs = new Set(allRoadmapSlugs());
  const { error } = await supabase
    .from("instructors")
    .update({
      name,
      short_name: text(formData, "short_name", 60) || name,
      role: text(formData, "role", 120),
      instrument: text(formData, "instrument", 80),
      teaches: formData.getAll("teaches").map(String).filter((t) => bookable.has(t)),
      roadmaps: formData.getAll("roadmaps").map(String).filter((r) => roadmapSlugs.has(r)),
      image,
      image_position: position(text(formData, "image_position", 20)),
      card_image: cardImage,
      bio: text(formData, "bio", 3000),
      tags: text(formData, "tags", 300)
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 6),
      sort_order: Math.max(0, Math.min(9999, Math.round(Number(formData.get("sort_order")) || 100))),
      visible: formData.get("visible") === "on",
      updated_at: new Date().toISOString(),
    })
    .eq("slug", slug);
  if (error) return { error: error.message };
  publish();
  return { error: null, ok: "Saved. The website now shows these changes." };
}

export async function deleteInstructor(slug: string) {
  const { supabase } = await requireAdmin();
  await supabase.from("instructors").delete().eq("slug", slug);
  publish();
  redirect("/admin/instructors");
}
