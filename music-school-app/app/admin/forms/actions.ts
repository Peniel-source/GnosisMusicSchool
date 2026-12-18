"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/portal/auth";

const UUID = /^[0-9a-f-]{36}$/i;

export async function setSubmissionStatus(id: string, status: "new" | "handled") {
  const { supabase } = await requireAdmin();
  if (!UUID.test(id) || (status !== "new" && status !== "handled")) return;
  await supabase.from("form_submissions").update({ status }).eq("id", id);
  revalidatePath("/admin", "layout");
}

export async function deleteSubmission(id: string) {
  const { supabase } = await requireAdmin();
  if (!UUID.test(id)) return;
  await supabase.from("form_submissions").delete().eq("id", id);
  revalidatePath("/admin", "layout");
}
