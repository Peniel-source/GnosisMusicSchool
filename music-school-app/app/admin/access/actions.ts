"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/portal/auth";
import { listTeachers } from "@/lib/portal/people";
import { createServiceSupabase } from "@/lib/portal/supabase-server";
import { studentsGiven, studiesChanged, welcomed } from "@/lib/email/events";
import type { FormState } from "@/lib/portal/types";

const UUID = /^[0-9a-f-]{36}$/i;
const text = (formData: FormData, name: string, max = 120) => String(formData.get(name) ?? "").trim().slice(0, max);

function refresh() {
  revalidatePath("/admin", "layout");
  revalidatePath("/teach", "layout");
}

const plain = (error: { code?: string; message: string }) => (error.code === "23505" ? "Another login is already linked to that instructor." : error.message);

/** Role and instructor from a form, checked. */
async function roleFrom(supabase: Awaited<ReturnType<typeof requireAdmin>>["supabase"], formData: FormData) {
  const role: "admin" | "instructor" = text(formData, "role") === "admin" ? "admin" : "instructor";
  const slug = text(formData, "teaches_as");
  const teaches_as = (await listTeachers(supabase)).some((t) => t.slug === slug) ? slug : null;
  return { role, teaches_as };
}

export async function invite(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, profile: me } = await requireAdmin();
  const service = createServiceSupabase();
  if (!service) return { error: "Adding logins needs SUPABASE_SERVICE_ROLE_KEY on the website's host. See supabase/SETUP.md." };
  const email = text(formData, "email").toLowerCase(), full_name = text(formData, "full_name");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid email address." };
  if (!full_name) return { error: "Enter their name." };
  const access = await roleFrom(supabase, formData);
  if (access.role === "instructor" && !access.teaches_as) return { error: "Pick which instructor they are. Add them under Instructors first if they aren't listed." };
  if (access.teaches_as) {
    const { data: taken } = await supabase.from("profiles").select("email").eq("teaches_as", access.teaches_as).maybeSingle();
    if (taken) return { error: `That instructor already signs in with ${taken.email}.` };
  }

  const { data, error } = await service.auth.admin.createUser({ email, email_confirm: true, user_metadata: { full_name, phone: text(formData, "phone", 40), added_by: me.id } });
  if (error) return { error: /already been registered|already exists/i.test(error.message) ? "That email already has a login, as a student or as staff. Use another email for this one." : error.message };
  const { error: failed } = await supabase.from("profiles").update(access).eq("id", data.user.id);
  if (failed) return { error: `The login was made, but without staff access: ${plain(failed)}` };
  welcomed(data.user.id);
  refresh();
  redirect(`/admin/access?added=${data.user.id}`);
}

export async function changeAccess(id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, profile: me } = await requireAdmin();
  if (!UUID.test(id)) return { error: "Unknown login." };
  const access = await roleFrom(supabase, formData);
  if (id === me.id && access.role !== "admin") return { error: "You can't take away your own super admin access. Ask another super admin." };
  if (access.role === "instructor" && !access.teaches_as) return { error: "Pick which instructor they are." };
  const { error } = await supabase.from("profiles").update({ ...access, full_name: text(formData, "full_name"), phone: text(formData, "phone", 40) }).eq("id", id).neq("role", "student");
  if (error) return { error: plain(error) };
  refresh();
  return { error: null, ok: "Saved." };
}

export async function setPaused(id: string, paused: boolean): Promise<FormState> {
  const { supabase, profile: me } = await requireAdmin();
  if (!UUID.test(id)) return { error: "Unknown login." };
  if (id === me.id) return { error: "You can't pause yourself." };
  const { error } = await supabase.from("profiles").update({ active: !paused }).eq("id", id).neq("role", "student");
  if (error) return { error: plain(error) };
  refresh();
  return { error: null, ok: paused ? "Paused. They can't see anything from now on." : "They can sign in again." };
}

/** Gives one instructor's students, and the lessons still to come, to another. */
export async function handOver(from: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const teachers = await listTeachers(supabase);
  const to = teachers.find((t) => t.slug === text(formData, "to") && t.slug !== from);
  if (!to) return { error: "Pick who takes over." };
  // Lessons first: if the second step fails, pressing the button again finishes the job.
  const lessons = await supabase.from("lessons").update({ instructor: to.slug }).eq("instructor", from).eq("status", "scheduled").gte("starts_at", new Date().toISOString()).select("id");
  if (lessons.error) return { error: lessons.error.message };
  const students = await supabase.from("student_instructors").update({ instructor: to.slug }).eq("instructor", from).select("student_id, instrument, instructor");
  if (students.error) return { error: students.error.message };
  studentsGiven(students.data);
  studiesChanged([...new Set(students.data.map((s) => s.student_id as string))]);
  refresh();
  const n = new Set(students.data.map((s) => s.student_id)).size, l = lessons.data.length;
  redirect(`/admin/access?to=${to.slug}&students=${n}&lessons=${l}`);
}
