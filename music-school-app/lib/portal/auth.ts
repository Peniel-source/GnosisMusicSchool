import { cache } from "react";
import { redirect } from "next/navigation";
import { createServerSupabase } from "./supabase-server";
import type { Profile, Role } from "./types";

/** Where each kind of login belongs. */
export const homeFor = (role: Role) => (role === "admin" ? "/admin" : role === "instructor" ? "/teach" : "/portal");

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

/** For student pages. Sends signed-out visitors to the login page and staff to their own. */
export async function requireStudent() {
  const { supabase, profile, studioSeen } = await getCurrentProfile();
  if (!profile || !profile.active) redirect("/portal/login");
  if (profile.role !== "student") redirect(homeFor(profile.role));
  return { supabase, profile, studioSeen };
}

/** For the control room and its actions: super admins only. */
export async function requireAdmin() {
  const { supabase, profile } = await getCurrentProfile();
  if (!profile || !profile.active) redirect("/portal/login?next=/admin");
  if (profile.role !== "admin") redirect(homeFor(profile.role));
  return { supabase, profile };
}

/**
 * For the instructor portal: instructors, and super admins who also teach.
 * `slug` is the instructor they are. Super admins can read everything, so
 * always filter by it.
 */
export async function requireInstructor() {
  const { supabase, profile } = await getCurrentProfile();
  if (!profile || !profile.active) redirect("/portal/login?next=/teach");
  if (profile.role === "student") redirect("/portal");
  if (!profile.teaches_as && profile.role === "admin") redirect("/admin");
  return { supabase, profile, slug: profile.teaches_as ?? "" };
}

/** For actions both the control room and instructors use. The database limits instructors to their own students. */
export async function requireStaff() {
  const { supabase, profile } = await getCurrentProfile();
  if (!profile || !profile.active) redirect("/portal/login");
  if (profile.role === "student") redirect("/portal");
  return { supabase, profile };
}
