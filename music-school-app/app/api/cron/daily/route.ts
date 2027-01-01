import { timingSafeEqual } from "node:crypto";
import { sendMorning } from "@/lib/email/events";
import { emailSetup } from "@/lib/email/send";
import { createServiceSupabase } from "@/lib/portal/supabase-server";

export const maxDuration = 60;

/** Sends the morning emails. Vercel calls it once a day (see vercel.json) with CRON_SECRET. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET ?? "";
  const given = Buffer.from(request.headers.get("authorization") ?? ""), wanted = Buffer.from(`Bearer ${secret}`);
  if (!secret || given.length !== wanted.length || !timingSafeEqual(given, wanted)) return Response.json({ error: "Not allowed" }, { status: 401 });
  const db = createServiceSupabase();
  if (!db || !emailSetup().ready) return Response.json({ sent: 0, error: "Email isn't set up yet." });
  const result = await sendMorning(db);
  return Response.json(result, { status: result.error ? 500 : 200 });
}
