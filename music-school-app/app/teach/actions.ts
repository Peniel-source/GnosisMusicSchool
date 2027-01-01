"use server";

import { revalidatePath } from "next/cache";
import { requireInstructor } from "@/lib/portal/auth";
import { readProfileChanges } from "@/lib/portal/profile-edits";
import { profileSuggested } from "@/lib/email/events";
import type { FormState } from "@/lib/portal/types";

function refresh() {
  revalidatePath("/teach", "layout");
  revalidatePath("/admin", "layout");
}

/** "14:30" as minutes after midnight. */
const minutes = (value: FormDataEntryValue | null) => {
  const [, h, m] = /^(\d{2}):(\d{2})$/.exec(String(value ?? "")) ?? [];
  return h ? Number(h) * 60 + Number(m) : NaN;
};

export async function addSlot(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, slug } = await requireInstructor();
  const weekday = Number(formData.get("weekday")), starts = minutes(formData.get("starts")), ends = minutes(formData.get("ends"));
  if (!slug) return { error: "Your login isn't linked to an instructor yet." };
  if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6 || Number.isNaN(starts) || Number.isNaN(ends)) return { error: "Pick a day and both times." };
  if (ends < starts + 15) return { error: "The end has to be after the start." };
  const { data: same } = await supabase.from("availability").select("starts, ends").match({ instructor: slug, weekday });
  if (same?.some((s) => starts < s.ends && ends > s.starts)) return { error: "That overlaps hours you already have on that day. Remove those first." };
  const { error } = await supabase.from("availability").insert({ instructor: slug, weekday, starts, ends });
  if (error) return { error: error.message };
  refresh();
  return { error: null, ok: "Added. The school sees it when booking." };
}

export async function removeSlot(id: string) {
  const { supabase, slug } = await requireInstructor();
  await supabase.from("availability").delete().match({ id, instructor: slug });
  refresh();
}

export async function suggestProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, slug } = await requireInstructor();
  if (!slug) return { error: "Your login isn't linked to an instructor yet." };
  const { data: current } = await supabase.from("instructors").select("*").eq("slug", slug).maybeSingle();
  if (!current) return { error: "Your profile couldn't be loaded. Try again." };
  const read = readProfileChanges(formData, current);
  if ("error" in read) return read;
  if (!Object.keys(read.changes).length) return { error: "Nothing is different from what is on the website now." };
  const { error } = await supabase.from("instructor_edits").upsert({ instructor: slug, changes: read.changes, submitted_at: new Date().toISOString(), declined: null });
  if (error) return { error: error.message };
  profileSuggested(slug);
  refresh();
  return { error: null, ok: "Sent to the school. The website changes once they approve it." };
}

export async function withdrawProfile() {
  const { supabase, slug } = await requireInstructor();
  await supabase.from("instructor_edits").delete().eq("instructor", slug);
  refresh();
}
