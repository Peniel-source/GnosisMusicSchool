import { NextResponse, type NextRequest } from "next/server";
import { createServiceSupabase } from "@/lib/portal/supabase-server";
import { formReceived } from "@/lib/email/events";
import { getSettings } from "@/lib/settings-server";
import { FORM_NAMES, type FormName } from "@/lib/portal/forms";

/**
 * Saves a website form submission to Supabase (table form_submissions) so it
 * shows up in Admin > Website forms, and emails the school. The browser also
 * sends the same data to Netlify Forms, in case the site is hosted there.
 *
 * Answers { stored: true } when saved, { stored: false } when Supabase isn't
 * set up yet (the form still counts as sent if Netlify accepted it).
 */
const MAX_FIELDS = 30;
const MAX_LENGTH = 4000;

export async function POST(request: NextRequest) {
  let body: { formName?: unknown; fields?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ stored: false, error: "Bad request" }, { status: 400 });
  }

  const formName = body.formName;
  if (typeof formName !== "string" || !FORM_NAMES.includes(formName as FormName)) {
    return NextResponse.json({ stored: false, error: "Unknown form" }, { status: 400 });
  }
  const { switches } = await getSettings();
  if ((formName === "registration" && !switches.registrationOpen) || (formName === "trial-booking" && !switches.bookingOpen)) {
    return NextResponse.json({ stored: false, error: "Closed for now" }, { status: 403 });
  }
  if (!body.fields || typeof body.fields !== "object" || Array.isArray(body.fields)) {
    return NextResponse.json({ stored: false, error: "Bad request" }, { status: 400 });
  }

  const raw = body.fields as Record<string, unknown>;
  // Spam bots fill the hidden honeypot field. Pretend it worked and drop it.
  if (typeof raw["bot-field"] === "string" && raw["bot-field"].trim() !== "") {
    return NextResponse.json({ stored: true });
  }

  const data: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw).slice(0, MAX_FIELDS)) {
    if (key === "bot-field" || key === "form-name" || !/^[\w-]{1,40}$/.test(key)) continue;
    const text = Array.isArray(value) ? value.map(String).join(", ") : typeof value === "string" || typeof value === "number" ? String(value) : "";
    if (text.trim()) data[key] = text.trim().slice(0, MAX_LENGTH);
  }
  if (Object.keys(data).length === 0) {
    return NextResponse.json({ stored: false, error: "Empty form" }, { status: 400 });
  }

  const supabase = createServiceSupabase();
  if (!supabase) return NextResponse.json({ stored: false });

  const { error } = await supabase.from("form_submissions").insert({ form_name: formName, data });
  if (error) {
    console.error("form_submissions insert failed:", error.message);
    return NextResponse.json({ stored: false, error: "Could not save" }, { status: 500 });
  }
  formReceived(formName, data);
  return NextResponse.json({ stored: true });
}
