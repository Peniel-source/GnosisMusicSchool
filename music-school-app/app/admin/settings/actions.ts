"use server";

import { revalidatePath, updateTag } from "next/cache";
import { requireAdmin } from "@/lib/portal/auth";
import type { FormState } from "@/lib/portal/types";
import type { Day, Settings } from "@/lib/settings";
import { SETTINGS_TAG } from "@/lib/settings-server";

const text = (formData: FormData, name: string, max = 200) => String(formData.get(name) ?? "").trim().slice(0, max);
const on = (formData: FormData, name: string) => formData.get(name) === "on";

export async function saveSettings(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();

  const fee = (name: string) => Math.round(Number(text(formData, name)) * 100) / 100;
  const fees = { intro: fee("intro"), once: fee("once"), twice: fee("twice"), onceUsd: text(formData, "onceUsd", 20), twiceUsd: text(formData, "twiceUsd", 20) };
  if (![fees.intro, fees.once, fees.twice].every((n) => n > 0 && n < 100000)) return { error: "Fees have to be numbers above zero." };

  let badDay = "";
  const day = (name: string, label: string): Day => {
    if (!on(formData, `${name}_open`)) return null;
    const [open, close] = ["from", "to"].map((k) => {
      const [, h, m] = /^(\d{2}):(\d{2})$/.exec(text(formData, `${name}_${k}`)) ?? [];
      return h ? Number(h) * 60 + Number(m) : NaN;
    });
    if (!(close > open)) badDay = label;
    return { open, close };
  };
  const hours = { weekdays: day("weekdays", "Monday to Friday"), saturday: day("saturday", "Saturday"), sunday: day("sunday", "Sunday") };
  if (badDay) return { error: `${badDay}: closing time has to be after opening time.` };

  const email = text(formData, "email");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter the school's email address." };
  const phones = [text(formData, "phone1", 30), text(formData, "phone2", 30)].filter(Boolean);
  if (phones.some((p) => p.replace(/\D/g, "").length < 9)) return { error: "One of the phone numbers looks too short." };
  const address = text(formData, "address", 300);
  if (!address) return { error: "Enter the school's address." };
  const social = {} as Settings["contact"]["social"];
  for (const key of ["facebook", "instagram", "youtube", "tiktok", "whatsapp"] as const) {
    social[key] = text(formData, key, 300);
    if (social[key] && !/^https:\/\/[^\s]+\.[^\s]+$/.test(social[key])) return { error: `The ${key} link has to start with https://` };
  }

  const data: Settings = {
    fees,
    hours: hours as Settings["hours"],
    contact: { email, phones, address, social },
    switches: {
      registrationOpen: on(formData, "registrationOpen"),
      bookingOpen: on(formData, "bookingOpen"),
      studentsCanTick: on(formData, "studentsCanTick"),
      instructorsCanBook: on(formData, "instructorsCanBook"),
    },
  };
  const { data: saved, error } = await supabase.from("site_settings").update({ data, updated_at: new Date().toISOString() }).eq("id", 1).select("id");
  if (error || !saved?.length) return { error: error?.message ?? "Settings aren't in the database yet. Run supabase/staff.sql first." };
  updateTag(SETTINGS_TAG);
  revalidatePath("/", "layout");
  return { error: null, ok: "Saved. The website shows it now." };
}
