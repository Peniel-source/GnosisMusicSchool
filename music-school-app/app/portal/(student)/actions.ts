"use server";

import { revalidatePath } from "next/cache";
import { requireStudent } from "@/lib/portal/auth";
import { slugToRoadmap } from "@/lib/roadmap";
import { milestoneKey } from "@/lib/portal/progress";
import { todayInGhana } from "@/lib/portal/format";
import { getSettings } from "@/lib/settings-server";

function isValidMilestone(instrument: string, key: string) {
  const roadmap = slugToRoadmap(instrument);
  return !!roadmap?.phases.some((p) => p.milestones.some((m) => milestoneKey(p.number, m.title) === key));
}

export async function toggleMilestone(instrument: string, key: string, done: boolean) {
  const { supabase, profile } = await requireStudent();
  if (!profile.instruments.includes(instrument) || !isValidMilestone(instrument, key)) {
    return { error: "That milestone isn't on your roadmap." };
  }
  if (!(await getSettings()).switches.studentsCanTick) return { error: "Your instructor ticks milestones with you in your lessons." };
  const { error } = done
    ? await supabase
        .from("milestone_progress")
        .upsert({ student_id: profile.id, instrument, milestone_key: key, marked_by: profile.id }, { ignoreDuplicates: true })
    : await supabase
        .from("milestone_progress")
        .delete()
        .match({ student_id: profile.id, instrument, milestone_key: key });
  if (error) return { error: error.message };
  revalidatePath("/portal", "layout");
  return { error: null };
}

export async function addPracticeLog(_prev: { error: string | null; ok?: boolean }, formData: FormData) {
  const { supabase, profile } = await requireStudent();
  const minutes = Number(formData.get("minutes"));
  const practicedOn = String(formData.get("practiced_on") || todayInGhana());
  const instrument = String(formData.get("instrument") || "");
  const notes = String(formData.get("notes") || "").slice(0, 1000);
  if (!Number.isFinite(minutes) || minutes < 1 || minutes > 600) {
    return { error: "Enter between 1 and 600 minutes." };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(practicedOn) || practicedOn > todayInGhana()) {
    return { error: "Pick today or an earlier date." };
  }
  const { error } = await supabase.from("practice_logs").insert({
    student_id: profile.id,
    practiced_on: practicedOn,
    minutes: Math.round(minutes),
    instrument,
    notes,
  });
  if (error) return { error: error.message };
  revalidatePath("/portal", "layout");
  return { error: null, ok: true };
}

export async function deletePracticeLog(id: string) {
  const { supabase, profile } = await requireStudent();
  await supabase.from("practice_logs").delete().match({ id, student_id: profile.id });
  revalidatePath("/portal", "layout");
}

/** Remembers on the student's own login that they've seen the studio opening, so it plays once on any device. */
export async function markStudioSeen() {
  const { supabase, studioSeen } = await requireStudent();
  if (!studioSeen) await supabase.auth.updateUser({ data: { studio_seen: true } });
}
