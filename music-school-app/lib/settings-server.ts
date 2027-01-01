import { cache } from "react";
import { createClient } from "@supabase/supabase-js";
import { portalEnabled, SUPABASE_ANON_KEY, SUPABASE_URL } from "./portal/config";
import { DEFAULT_SETTINGS, readSettings, type Settings } from "./settings";

/** Cache tag for the settings; saving them calls updateTag(SETTINGS_TAG). */
export const SETTINGS_TAG = "site-settings";

/** The school's settings. Cached, and refreshed when the super admin saves. */
export const getSettings = cache(async (): Promise<Settings> => {
  if (!portalEnabled) return DEFAULT_SETTINGS;
  try {
    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { fetch: (input, init) => fetch(input, { ...init, next: { revalidate: 3600, tags: [SETTINGS_TAG] } }) },
    });
    const { data } = await supabase.from("site_settings").select("data").eq("id", 1).maybeSingle();
    return readSettings(data?.data);
  } catch {
    return DEFAULT_SETTINGS;
  }
});
