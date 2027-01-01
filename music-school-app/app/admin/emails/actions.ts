"use server";

import { revalidatePath } from "next/cache";
import { send } from "@/lib/email/send";
import { EMAIL_GROUPS, isEmail, type EmailSettings } from "@/lib/email/settings";
import { requireAdmin } from "@/lib/portal/auth";
import type { FormState } from "@/lib/portal/types";

export async function saveEmails(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const schoolTo = String(formData.get("schoolTo") ?? "").trim();
  if (schoolTo && !isEmail(schoolTo)) return { error: "Enter one valid email address, or leave it empty." };
  const data: EmailSettings = { schoolTo, on: Object.fromEntries(EMAIL_GROUPS.map(([g]) => [g, formData.get(g) === "on"])) as EmailSettings["on"] };
  const { data: saved, error } = await supabase.from("email_settings").update({ data, updated_at: new Date().toISOString() }).eq("id", 1).select("id");
  if (error || !saved?.length) return { error: error?.message ?? "Nothing was saved. Run supabase/email.sql first." };
  revalidatePath("/admin/emails");
  return { error: null, ok: "Saved." };
}

export async function sendTest(): Promise<FormState> {
  const { profile } = await requireAdmin();
  const { sent, error } = await send([{
    kind: "Test", to: profile.email, subject: "Your school's emails work", heading: "Your school's emails work",
    lines: ["This is a test from the control room. If it landed in spam, mark it as not spam so the next ones reach your inbox."],
    button: { label: "Open the control room", path: "/admin" },
  }]);
  revalidatePath("/admin/emails");
  return sent ? { error: null, ok: `Sent to ${profile.email}. Check your inbox, and the spam folder.` } : { error: `Not sent. ${error}` };
}
