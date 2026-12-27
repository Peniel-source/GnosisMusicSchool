/**
 * Website form submissions saved in Supabase (table form_submissions, see
 * supabase/forms.sql). Written by app/api/forms, read in Admin > Website forms.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

export const FORM_NAMES = ["registration", "trial-booking", "contact", "event-rsvp", "payment"] as const;
export type FormName = (typeof FORM_NAMES)[number];

export const FORM_LABELS: Record<string, string> = {
  registration: "Registration",
  "trial-booking": "Trial booking",
  contact: "Contact",
  "event-rsvp": "Event RSVP",
  payment: "Payment",
};

export interface Submission {
  id: string;
  form_name: string;
  created_at: string;
  status: "new" | "handled";
  data: Record<string, string>;
}

export type SubmissionsResult = { submissions: Submission[]; error?: "not-set-up" | string };

/** Latest submissions, newest first. Uses the signed-in admin's client (RLS applies). */
export async function getSubmissions(
  supabase: SupabaseClient,
  { limit = 100, form, status }: { limit?: number; form?: string; status?: string } = {},
): Promise<SubmissionsResult> {
  let query = supabase.from("form_submissions").select("id, form_name, created_at, status, data").order("created_at", { ascending: false }).limit(limit);
  if (form) query = query.eq("form_name", form);
  if (status === "new" || status === "handled") query = query.eq("status", status);
  const { data, error } = await query;
  if (error) {
    // Table missing: forms.sql hasn't been run yet.
    if (error.code === "42P01" || error.code === "PGRST205" || /does not exist|schema cache/i.test(error.message)) {
      return { submissions: [], error: "not-set-up" };
    }
    return { submissions: [], error: error.message };
  }
  return { submissions: (data ?? []) as Submission[] };
}

export async function countNewSubmissions(supabase: SupabaseClient): Promise<number> {
  const { count } = await supabase.from("form_submissions").select("id", { count: "exact", head: true }).eq("status", "new");
  return count ?? 0;
}

/** "preferredDate" → "Preferred date" */
export function fieldLabel(key: string) {
  const spaced = key.replace(/([A-Z])/g, " $1").replace(/-/g, " ").toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/** Short one-line summary: who, what, phone. */
export function submissionSummary(s: Pick<Submission, "data">) {
  const d = s.data;
  const who = d.firstName ? `${d.firstName} ${d.lastName ?? ""}`.trim() : d.studentName || d.name || d.email || "";
  return [who, d.instrument || d.event, d.phone].filter(Boolean).join(" · ");
}

/** Link to the admin "add student" form prefilled from a registration or booking. */
export function addStudentHref(s: Submission) {
  const d = s.data;
  const name = d.firstName ? `${d.firstName} ${d.lastName ?? ""}`.trim() : d.studentName || d.name || "";
  const params = new URLSearchParams();
  if (name) params.set("name", name);
  if (d.email) params.set("email", d.email);
  if (d.phone) params.set("phone", d.phone);
  if (d.instrument) params.set("instrument", d.instrument);
  return `/admin/students?${params.toString()}#add`;
}
