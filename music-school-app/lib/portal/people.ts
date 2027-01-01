import type { SupabaseClient } from "@supabase/supabase-js";
import { getInstructors } from "@/lib/instructors-server";
import type { Assignment, Slot } from "./types";

export interface Teacher {
  slug: string;
  name: string;
  shortName: string;
  /** Roadmap slugs they teach. */
  roadmaps: string[];
}

/** Every instructor, including those hidden from the website, for staff pages. */
export async function listTeachers(supabase: SupabaseClient): Promise<Teacher[]> {
  const { data } = await supabase.from("instructors").select("slug, name, short_name, roadmaps").order("sort_order").order("name");
  if (data?.length) return data.map((i) => ({ slug: i.slug, name: i.name, shortName: i.short_name || i.name, roadmaps: i.roadmaps }));
  return (await getInstructors()).map((i) => ({ slug: i.slug, name: i.name, shortName: i.shortName, roadmaps: i.roadmaps.map((r) => r.slug) }));
}

/** Who teaches whom on what, for one student, for one instructor, or for everyone. */
export async function listAssignments(supabase: SupabaseClient, only: { student?: string; instructor?: string } = {}): Promise<Assignment[]> {
  let query = supabase.from("student_instructors").select("student_id, instrument, instructor");
  if (only.student) query = query.eq("student_id", only.student);
  if (only.instructor) query = query.eq("instructor", only.instructor);
  return ((await query).data ?? []) as Assignment[];
}

export async function listSlots(supabase: SupabaseClient, instructor?: string): Promise<Slot[]> {
  let query = supabase.from("availability").select("*").order("weekday").order("starts");
  if (instructor) query = query.eq("instructor", instructor);
  return ((await query).data ?? []) as Slot[];
}
