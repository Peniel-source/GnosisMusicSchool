export interface Letter {
  heading: string;
  lines: string[];
  /** Facts, such as the time and place of a lesson. */
  rows?: [string, string][];
  button?: { label: string; path: string };
  /** Page where the reader can turn emails off. */
  choices?: string;
}

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** The site's own address, for links in emails. */
export function siteUrl() {
  const set = process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  return (set || "http://localhost:3000").trim().replace(/\/+$/, "");
}

export function render({ heading, lines, rows = [], button, choices }: Letter, contact: string) {
  const url = siteUrl();
  const p = (s: string) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.6">${escape(s).replace(/\n/g, "<br>")}</p>`;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>
<body style="margin:0;background:#eef5f5;font-family:'DM Sans',Helvetica,Arial,sans-serif;color:#0a2a2e">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:28px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:18px;overflow:hidden">
<tr><td style="background:#08262a;padding:20px 30px;color:#ffffff;font-size:16px;font-weight:bold">Gnosis <span style="color:#48dfcd">Music Academy</span></td></tr>
<tr><td style="padding:32px 30px 22px">
<h1 style="margin:0 0 18px;font-size:26px;line-height:1.25;letter-spacing:-0.02em">${escape(heading)}</h1>
${lines.map(p).join("\n")}
${rows.length ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 22px;border-top:1px solid #d5e4e4">${rows.map(([k, v]) => `<tr><td valign="top" style="padding:10px 14px 10px 0;border-bottom:1px solid #d5e4e4;color:#48666a;font-size:15px;width:36%">${escape(k)}</td><td style="padding:10px 0;border-bottom:1px solid #d5e4e4;font-size:15px;font-weight:bold">${escape(v).replace(/\n/g, "<br>")}</td></tr>`).join("")}</table>` : ""}
${button ? `<p style="margin:8px 0 18px"><a href="${escape(url + button.path)}" style="display:inline-block;background:#f8bb4d;color:#2b1c02;font-size:16px;font-weight:bold;text-decoration:none;padding:13px 26px;border-radius:99px">${escape(button.label)}</a></p>` : ""}
</td></tr>
<tr><td style="padding:18px 30px 26px;border-top:1px solid #d5e4e4;color:#48666a;font-size:13px;line-height:1.6">Questions? Reply to this email or write to ${escape(contact)}.${choices ? `<br><a href="${escape(url + choices)}" style="color:#0c7873">Choose which emails you get</a>` : ""}</td></tr>
</table></td></tr></table></body></html>`;
  const text = [
    heading,
    ...lines,
    rows.map(([k, v]) => `${k}: ${v}`).join("\n"),
    button && `${button.label}: ${url}${button.path}`,
    `Questions? Reply to this email or write to ${contact}.`,
    choices && `Choose which emails you get: ${url}${choices}`,
  ].filter(Boolean).join("\n\n");
  return { html, text };
}
