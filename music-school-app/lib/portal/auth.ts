import { cache } from "react";
import { redirect } from "next/navigation";
import { createServerSupabase } from "./supabase-server";
import type { Profile } from "./types";

/** The signed-in user's profile, or null. */
export const getCurrentProfile = cache(async () => {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, profile: null as Profile | null, studioSeen: false };
  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  return { supabase, profile: (data as Profile | null) ?? null, studioSeen: Boolean(user.user_metadata?.studio_seen) };
});

/** For student pages. Sends signed-out visitors to the login page and admins to /admin. */
export async function requireStudent() {
  const { supabase, profile, studioSeen } = await getCurrentProfile();
  if (!profile || !profile.active) redirect("/portal/login");
  if (profile.role === "admin") redirect("/admin");
  return { supabase, profile, studioSeen };
}

/** For admin pages and admin actions. */
export async function requireAdmin() {
  const { supabase, profile } = await getCurrentProfile();
  if (!profile || !profile.active) redirect("/portal/login?next=/admin");
  if (profile.role !== "admin") redirect("/portal");
  return { supabase, profile };
}
