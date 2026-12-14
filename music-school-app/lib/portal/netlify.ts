/**
 * Reads website form submissions (registration, trial-booking, contact,
 * event-rsvp, payment) from the Netlify API for the admin portal.
 * Needs NETLIFY_API_TOKEN; the site id comes from NETLIFY_SITE_ID or the
 * SITE_ID Netlify sets automatically.
 */
export interface Submission {
  id: string;
  form_name: string;
  created_at: string;
  data: Record<string, string>;
}

export const netlifyFormsConfigured = () =>
  Boolean(process.env.NETLIFY_API_TOKEN && (process.env.NETLIFY_SITE_ID || process.env.SITE_ID));

export async function getSubmissions(limit = 50): Promise<{ submissions: Submission[]; error?: string }> {
  const token = process.env.NETLIFY_API_TOKEN;
  const siteId = process.env.NETLIFY_SITE_ID || process.env.SITE_ID;
  if (!token || !siteId) return { submissions: [], error: "not-configured" };
  try {
    const res = await fetch(`https://api.netlify.com/api/v1/sites/${siteId}/submissions?per_page=${limit}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return { submissions: [], error: `Netlify answered ${res.status}` };
    const raw = (await res.json()) as Array<{ id: string; form_name: string; created_at: string; data: Record<string, unknown> }>;
    return {
      submissions: raw.map((s) => ({
        id: s.id,
        form_name: s.form_name,
        created_at: s.created_at,
        data: Object.fromEntries(
          Object.entries(s.data ?? {})
            .filter(([k, v]) => !["ip", "user_agent", "referrer", "form-name", "bot-field"].includes(k) && typeof v === "string" && v !== "")
            .map(([k, v]) => [k, String(v)])
        ),
      })),
    };
  } catch (e) {
    return { submissions: [], error: e instanceof Error ? e.message : "Could not reach Netlify" };
  }
}

/** Link to the admin "add student" form prefilled from a registration or booking. */
export function addStudentHref(s: Submission) {
  const d = s.data;
  const name = d.firstName ? `${d.firstName} ${d.lastName ?? ""}`.trim() : d.studentName || d.name || "";
  const params = new URLSearchParams();
  if (name) params.set("name", name);
  if (d.email) params.set("email", d.email);
  if (d.phone) params.set("phone", d.phone);
  if (d.instrument) params.set("instrument", d.instrument);
  return `/admin/students?${params.toString()}#add`;
}
