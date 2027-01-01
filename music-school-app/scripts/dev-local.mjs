/** Runs the site against the local stand-in for Supabase. See local-backend.mjs. */
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { ADMIN_EMAIL, ANON_KEY, MAIL_KEY, SERVICE_KEY, startBackend, URL_BASE } from "./local-backend.mjs";

await startBackend({ fresh: process.argv.includes("--fresh") });
console.log(`\n  Test mailbox   ${URL_BASE}\n  Admin sign-in  ${ADMIN_EMAIL}\n`);

// These win over .env, so the real database is never touched.
const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: URL_BASE, NEXT_PUBLIC_SUPABASE_ANON_KEY: ANON_KEY, SUPABASE_SERVICE_ROLE_KEY: SERVICE_KEY, DATABASE_URL: "", DIRECT_URL: "", BREVO_API_KEY: MAIL_KEY, EMAIL_FROM: "Gnosis Music Academy <hello@gnosis.test>", EMAIL_API_URL: `${URL_BASE}/v3/smtp/email`, CRON_SECRET: "local-cron", SITE_URL: "http://localhost:3000" };
const next = spawn(process.execPath, [fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url)), "dev"], { env, stdio: "inherit" });
next.on("exit", (code) => process.exit(code ?? 0));
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => next.kill(signal));
