/**
 * Sends a website form submission to two places at once:
 *
 *  1. Netlify Forms. Netlify only accepts forms it detected at deploy time, so
 *     every form name and field used here must also appear in
 *     public/__forms.html. Submissions show in the Netlify dashboard under
 *     Forms, and Netlify can email the school on each one.
 *  2. The school's database (app/api/forms), so admins see it in
 *     Admin > Website forms. Skipped quietly until Supabase is set up.
 *
 * The form counts as sent if either one accepted it.
 */
export async function submitNetlifyForm(
  formName: string,
  fields: Record<string, string | string[] | undefined>,
): Promise<void> {
  const body = new URLSearchParams();
  body.set("form-name", formName);
  const clean: Record<string, string> = {};
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined) continue;
    const text = Array.isArray(value) ? value.join(", ") : value;
    body.set(key, text);
    clean[key] = text;
  }

  const [netlify, database] = await Promise.allSettled([
    fetch("/__forms.html", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    }).then((res) => res.ok),
    fetch("/api/forms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ formName, fields: clean }),
    }).then(async (res) => res.ok && Boolean((await res.json().catch(() => ({}))).stored)),
  ]);

  const sent = (r: PromiseSettledResult<boolean>) => r.status === "fulfilled" && r.value;
  if (!sent(netlify) && !sent(database)) {
    throw new Error("Form submission failed");
  }
}

export const SCHOOL_EMAIL = "adamselisha2015@yahoo.com";
export const SCHOOL_PHONE_DISPLAY = "026 541 0878";
