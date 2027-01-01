/**
 * Student + admin portal settings.
 *
 * The portal is OFF until these are set in Netlify
 * (Site configuration > Environment variables) and the site is redeployed:
 *   NEXT_PUBLIC_SUPABASE_URL          Supabase > Project Settings > API > Project URL
 *   NEXT_PUBLIC_SUPABASE_ANON_KEY     the "anon" / "publishable" key
 *   SUPABASE_SERVICE_ROLE_KEY         the "service_role" / "secret" key (server only!)
 * For email notifications (see supabase/SETUP.md):
 *   BREVO_API_KEY, EMAIL_FROM, CRON_SECRET
 * Optional, to list website form submissions in the admin portal:
 *   NETLIFY_API_TOKEN                 Netlify > User settings > Applications > Personal access token
 *   NETLIFY_SITE_ID                   Netlify > Site configuration > Site ID
 */
export const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim().replace(/\/+$/, "");
export const SUPABASE_ANON_KEY =
  (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "").trim();

export const portalEnabled = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
