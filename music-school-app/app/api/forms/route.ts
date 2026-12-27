import { after, NextResponse, type NextRequest } from "next/server";
import { sendFormAlert } from "@/lib/form-alerts";
import { createServiceSupabase } from "@/lib/portal/supabase-server";
import { FORM_NAMES, type FormName } from "@/lib/portal/forms";

/**
 * Saves a website form submission to Supabase (table form_submissions) so it
 * shows up in Admin > Website forms, then emails the school about it.
 *
 * Answers { stored: true } only when it was saved. The email goes out after
 * the answer, so a slow or failed email never affects the visitor.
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

  const formName = body.formName as FormName;
  // Visitors can't send "payment": anyone could then fake a payment alert.
  if (!FORM_NAMES.includes(formName) || formName === "payment") {
    return NextResponse.json({ stored: false, error: "Unknown form" }, { status: 400 });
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
  if (!supabase) {
    console.error("Form not saved: SUPABASE_SERVICE_ROLE_KEY is not set.");
    return NextResponse.json({ stored: false, error: "Not set up" }, { status: 503 });
  }

  const { error } = await supabase.from("form_submissions").insert({ form_name: formName, data });
  if (error) {
    console.error("form_submissions insert failed:", error.message);
    return NextResponse.json({ stored: false, error: "Could not save" }, { status: 500 });
  }

  const adminUrl = new URL("/admin/forms", request.nextUrl.origin).toString();
  after(() => sendFormAlert(formName, data, adminUrl));
  return NextResponse.json({ stored: true });
}
