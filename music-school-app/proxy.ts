import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { SUPABASE_ANON_KEY, SUPABASE_URL, portalEnabled } from "@/lib/portal/config";

/**
 * Keeps portal logins fresh: Supabase access tokens expire after an hour, and
 * Server Components can't write cookies, so the refresh happens here.
 * Only runs on portal routes, and does nothing while the portal is off.
 */
export async function proxy(request: NextRequest) {
  if (!portalEnabled) return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  await supabase.auth.getUser();
  return response;
}

export const config = {
  matcher: ["/portal/:path*", "/admin/:path*", "/teach/:path*", "/auth/:path*"],
};
