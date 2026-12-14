/**
 * Sends a form submission to Netlify Forms.
 *
 * Netlify only accepts submissions for forms it detected at deploy time,
 * so every form name and field used here must also appear in
 * public/__forms.html. Submissions show up in the Netlify dashboard under
 * Forms, and Netlify can email the school on each one.
 *
 * This only works on a Netlify deploy (or `netlify dev`). Under plain
 * `next dev` the request fails and the form shows its error message.
 */
export async function submitNetlifyForm(
  formName: string,
  fields: Record<string, string | string[] | undefined>,
): Promise<void> {
  const body = new URLSearchParams();
  body.set("form-name", formName);
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined) continue;
    body.set(key, Array.isArray(value) ? value.join(", ") : value);
  }

  const res = await fetch("/__forms.html", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  if (!res.ok) {
    throw new Error(`Form submission failed with status ${res.status}`);
  }
}

export const SCHOOL_EMAIL = "adamselisha2015@yahoo.com";
export const SCHOOL_PHONE_DISPLAY = "026 541 0878";
