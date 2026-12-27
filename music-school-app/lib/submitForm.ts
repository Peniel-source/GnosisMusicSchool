/**
 * Sends a website form to app/api/forms, which saves it in the school's
 * database (Admin > Website forms) and emails the school.
 *
 * Throws unless the form was really saved, so the page can ask the visitor to
 * try again or call.
 */
export async function submitForm(
  formName: string,
  fields: Record<string, string | string[] | undefined>,
): Promise<void> {
  const res = await fetch("/api/forms", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ formName, fields }),
  });
  const result = await res.json().catch(() => null);
  if (!res.ok || !result?.stored) throw new Error("Form submission failed");
}

export const SCHOOL_EMAIL = "adamselisha2015@yahoo.com";
export const SCHOOL_PHONE_DISPLAY = "026 541 0878";
