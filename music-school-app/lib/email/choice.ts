"use server";

import { revalidatePath } from "next/cache";
import { getCurrentProfile } from "@/lib/portal/auth";
import type { FormState } from "@/lib/portal/types";

/** Turns everything but essential emails on or off, for the signed-in person. */
export async function chooseEmails(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, profile } = await getCurrentProfile();
  if (!profile?.active) return { error: "Sign in again first." };
  const updates = formData.get("updates") === "on";
  const { error } = await supabase.from("email_preferences").upsert({ profile_id: profile.id, updates });
  if (error) return { error: "That couldn't be saved. Try again." };
  revalidatePath("/portal/lessons");
  revalidatePath("/teach/profile");
  return { error: null, ok: updates ? "Saved. You get all emails." : "Saved. You only get the essentials." };
}
