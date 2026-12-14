import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createServerSupabase } from "@/lib/portal/supabase-server";
import { portalEnabled } from "@/lib/portal/config";

/**
 * Where the sign-in email link lands. Handles both link styles:
 *  - ?token_hash=...&type=email  (recommended email template, works on any device)
 *  - ?code=...                   (Supabase default template, same browser only)
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const next = safeNext(url.searchParams.get("next"));
  const fail = new URL("/portal/login?error=link", url.origin);
  if (!portalEnabled) return NextResponse.redirect(new URL("/portal", url.origin));

  const supabase = await createServerSupabase();
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  const code = url.searchParams.get("code");

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (error) return NextResponse.redirect(fail);
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return NextResponse.redirect(fail);
  } else {
    return NextResponse.redirect(fail);
  }
  return NextResponse.redirect(new URL(next, url.origin));
}

function safeNext(value: string | null) {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/portal";
}
