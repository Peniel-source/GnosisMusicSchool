import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabase } from "@/lib/portal/supabase-server";
import { portalEnabled } from "@/lib/portal/config";

export async function POST(request: NextRequest) {
  if (portalEnabled) {
    const supabase = await createServerSupabase();
    await supabase.auth.signOut();
  }
  return NextResponse.redirect(new URL("/portal/login", request.nextUrl.origin), { status: 303 });
}
