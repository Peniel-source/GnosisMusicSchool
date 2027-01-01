/**
 * A stand-in for Supabase, for trying the whole site on your own computer:
 * sign-up, admin, sign-in emails and the student studio. It runs the real
 * files in supabase/ (tables, triggers and access rules) in an embedded
 * Postgres, and answers the parts of the Supabase API that this site uses.
 *
 * For local use only. It listens on this computer alone, its keys are not
 * secret, and "emails" are shown on its front page instead of being sent.
 *
 *   npm run dev:local            keeps its data in tmp/local-db
 *   npm run dev:local -- --fresh starts again from empty
 */
import { createServer } from "node:http";
import { createHmac, randomBytes, randomInt, randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

export const PORT = 54321;
export const URL_BASE = `http://localhost:${PORT}`;
export const ANON_KEY = "local-anon-key";
export const SERVICE_KEY = "local-service-key";
export const MAIL_KEY = "local-mail-key";
export const ADMIN_EMAIL = "admin@gnosis.test";

const root = fileURLToPath(new URL("..", import.meta.url));
const SECRET = randomBytes(32);
const HOUR = 3600;

const mail = []; // { id, to, code, tokenHash, at, used }
const refreshTokens = new Map(); // token -> user id
const photos = new Map(); // storage path -> { type, body }
let db;

/** The files to run on a new database, in order. */
export const SQL_FILES = ["schema.sql", "instructors.sql", "forms.sql", "staff.sql", "email.sql"];

/** What a new Supabase project has before you run your own SQL. */
export const PLATFORM = `
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth; create schema storage;
  create table auth.users (
    id uuid primary key default gen_random_uuid(), email text unique, raw_user_meta_data jsonb not null default '{}',
    created_at timestamptz not null default now(), last_sign_in_at timestamptz);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub', '')::uuid $$;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, created_at timestamptz default now());
  alter table storage.objects enable row level security;
  grant usage on schema public, auth, storage to anon, authenticated, service_role;
  grant all on storage.objects to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
`;

async function prepare(fresh) {
  const dir = `${root}tmp/local-db`;
  if (fresh) rmSync(dir, { recursive: true, force: true });
  mkdirSync(`${root}tmp`, { recursive: true });
  db = await PGlite.create(dir);
  await db.exec("set timezone = 'UTC'");
  const { rows } = await db.query("select to_regclass('auth.users') is not null as ready");
  if (!rows[0].ready) await db.exec(PLATFORM);
  for (const file of SQL_FILES) await db.exec(readFileSync(`${root}supabase/${file}`, "utf8"));
  await db.query("insert into auth.users (email, raw_user_meta_data) values ($1, '{\"full_name\":\"School Admin\"}') on conflict (email) do nothing", [ADMIN_EMAIL]);
  await db.query("update public.profiles set role = 'admin' where email = $1", [ADMIN_EMAIL]);
}

/* ── Sign-in ── */

const b64 = (v) => Buffer.from(JSON.stringify(v)).toString("base64url");
const sign = (text) => createHmac("sha256", SECRET).update(text).digest("base64url");

function readToken(token) {
  const [head, body, signature] = (token ?? "").split(".");
  if (!signature || signature !== sign(`${head}.${body}`)) return null;
  const claims = JSON.parse(Buffer.from(body, "base64url").toString());
  return claims.exp > Date.now() / 1000 ? claims : null;
}

const asUser = (u) => ({
  id: u.id, aud: "authenticated", role: "authenticated", email: u.email, phone: "",
  email_confirmed_at: u.created_at, created_at: u.created_at, updated_at: u.created_at, last_sign_in_at: u.last_sign_in_at,
  app_metadata: { provider: "email", providers: ["email"] }, user_metadata: u.raw_user_meta_data, identities: [],
});

const userBy = async (column, value) => (await db.query(`select * from auth.users where ${column} = $1`, [value])).rows[0];

async function session(user) {
  await db.query("update auth.users set last_sign_in_at = now() where id = $1", [user.id]);
  const now = Math.floor(Date.now() / 1000);
  const claims = { sub: user.id, email: user.email, role: "authenticated", aud: "authenticated", session_id: randomUUID(), iat: now, exp: now + HOUR };
  const text = `${b64({ alg: "HS256", typ: "JWT" })}.${b64(claims)}`;
  const refresh = randomBytes(16).toString("hex");
  refreshTokens.set(refresh, user.id);
  return { access_token: `${text}.${sign(text)}`, token_type: "bearer", expires_in: HOUR, expires_at: now + HOUR, refresh_token: refresh, user: asUser(user) };
}

async function auth(path, method, url, body, token, reply) {
  const refuse = (status, error_code, msg) => reply(status, { code: status, error_code, msg });
  if (path === "/otp" && method === "POST") {
    const user = await userBy("email", String(body.email).toLowerCase());
    if (!user) return refuse(422, "otp_disabled", "Signups not allowed for otp");
    mail.unshift({ id: randomUUID(), to: user.email, code: String(randomInt(100000, 1000000)), tokenHash: randomBytes(24).toString("hex"), at: Date.now() });
    const site = new URL(url.searchParams.get("redirect_to") ?? "http://localhost:3000").origin;
    mail[0].link = `${site}/auth/callback?token_hash=${mail[0].tokenHash}&type=email&next=/portal`;
    return reply(200, {});
  }
  if (path === "/verify" && method === "POST") {
    const found = mail.find((m) => !m.used && Date.now() - m.at < HOUR * 1000 && (body.token_hash ? m.tokenHash === body.token_hash : m.to === String(body.email).toLowerCase() && m.code === body.token));
    if (!found) return refuse(403, "otp_expired", "Token has expired or is invalid");
    found.used = true;
    return reply(200, await session(await userBy("email", found.to)));
  }
  if (path === "/token" && url.searchParams.get("grant_type") === "refresh_token") {
    const user = await userBy("id", refreshTokens.get(body.refresh_token) ?? "00000000-0000-0000-0000-000000000000");
    if (!user) return refuse(400, "refresh_token_not_found", "Invalid Refresh Token: Refresh Token Not Found");
    refreshTokens.delete(body.refresh_token);
    return reply(200, await session(user));
  }
  if (path === "/admin/users" && method === "POST") {
    if (token !== SERVICE_KEY) return refuse(403, "not_admin", "User not allowed");
    const email = String(body.email).toLowerCase();
    if (await userBy("email", email)) return refuse(422, "email_exists", "A user with this email address has already been registered");
    const { rows } = await db.query("insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning *", [email, body.user_metadata ?? {}]);
    return reply(200, asUser(rows[0]));
  }
  const claims = readToken(token);
  const user = claims && (await userBy("id", claims.sub));
  if (!user) return refuse(403, "bad_jwt", "Invalid or expired token");
  if (path === "/user" && method === "PUT") {
    const { rows } = await db.query("update auth.users set raw_user_meta_data = raw_user_meta_data || $2 where id = $1 returning *", [user.id, body.data ?? {}]);
    return reply(200, asUser(rows[0]));
  }
  if (path === "/user") return reply(200, asUser(user));
  if (path === "/logout") return reply(204);
  return refuse(404, "not_found", `Not part of the local stand-in: ${method} ${path}`);
}

/* ── Tables ── */

/** Runs a query as the caller, so the access rules in supabase/*.sql apply. */
function as(token, work) {
  const claims = readToken(token);
  const role = token === SERVICE_KEY ? "service_role" : claims ? "authenticated" : "anon";
  return db.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claims', $1, true)", [claims ? JSON.stringify(claims) : ""]);
    await tx.exec(`set local role ${role}`);
    return work(tx);
  });
}

const name = (word) => {
  if (!/^[a-z_][a-z0-9_]*$/.test(word)) throw Object.assign(new Error(`Unexpected name: ${word}`), { code: "PGRST100" });
  return `"${word}"`;
};

const OPERATORS = { eq: "=", neq: "<>", gt: ">", gte: ">=", lt: "<", lte: "<=", ilike: "ilike", like: "like" };

async function rest(table, method, url, body, token, headers, reply) {
  const prefer = headers.prefer ?? "";
  const shape = (await db.query("select column_name, udt_name from information_schema.columns where table_schema = 'public' and table_name = $1", [table])).rows;
  if (!shape.length) return reply(404, { code: "PGRST205", message: `Could not find the table 'public.${table}' in the schema cache`, details: null, hint: null });
  const type = Object.fromEntries(shape.map((c) => [c.column_name, c.udt_name]));
  const values = [];
  const test = (column, expression) => {
    const [, op, value] = /^(\w+)\.(.*)$/s.exec(expression) ?? [];
    if (op === "is" && /^(null|true|false)$/.test(value)) return `t.${name(column)} is ${value}`;
    if (op === "in") {
      values.push(JSON.stringify(value.slice(1, -1).split(",").map((v) => v.replace(/^"|"$/g, ""))));
      return `t.${name(column)}::text in (select json_array_elements_text($${values.length}::text::json))`;
    }
    if (!OPERATORS[op]) throw Object.assign(new Error(`Not part of the local stand-in: ${expression}`), { code: "PGRST100" });
    values.push(value);
    return `t.${name(column)} ${OPERATORS[op]} $${values.length}::text${op.includes("like") ? "" : `::${name(type[column] ?? "text")}`}`;
  };
  const q = url.searchParams;
  const build = () => {
    const tests = [];
    for (const [key, value] of q) {
      if (["select", "order", "limit", "offset", "on_conflict", "columns"].includes(key)) continue;
      if (key === "or") tests.push(`(${value.slice(1, -1).split(",").map((part) => { const dot = part.indexOf("."); return test(part.slice(0, dot), part.slice(dot + 1)); }).join(" or ")})`);
      else tests.push(test(key, value));
    }
    return tests.length ? ` where ${tests.join(" and ")}` : "";
  };

  const answer = await as(token, async (tx) => {
    if (method === "GET" || method === "HEAD") {
      const where = build();
      const wanted = (q.get("select") ?? "*").match(/[^,()]+(\([^)]*\))?/g).map((part) => {
        const embed = /^(?:(\w+):)?(\w+)\((.*)\)$/.exec(part.trim());
        if (!embed) return part.trim() === "*" ? "t.*" : `t.${name(part.trim())}`;
        // Only lessons -> profiles (by student_id) is ever embedded on this site.
        return `(select row_to_json(e) from (select ${embed[3].split(",").map((c) => name(c.trim())).join(", ")} from public.${name(embed[2])} where id = t.student_id) e) as ${name(embed[1] ?? embed[2])}`;
      });
      const order = q.get("order")?.split(",").map((o) => { const [c, ...how] = o.split("."); return `t.${name(c)}${how.includes("desc") ? " desc" : ""}`; }).join(", ");
      const limit = Math.min(1000, Number(q.get("limit") ?? 1000));
      const sql = `select ${wanted.join(", ")} from public.${name(table)} t${where}${order ? ` order by ${order}` : ""} limit ${limit} offset ${Number(q.get("offset") ?? 0)}`;
      const count = prefer.includes("count=exact") ? (await tx.query(`select count(*)::int as n from public.${name(table)} t${where}`, values)).rows[0].n : "*";
      const { rows } = method === "HEAD" ? { rows: [{ data: "[]" }] } : await tx.query(`select coalesce(json_agg(r), '[]')::text as data from (${sql}) r`, values);
      return { status: 200, json: rows[0].data, count };
    }
    let sql;
    if (method === "POST") {
      const records = Array.isArray(body) ? body : [body];
      const columns = Object.keys(records[0]).map(name).join(", ");
      values.push(JSON.stringify(records));
      sql = `insert into public.${name(table)} as t (${columns}) select ${columns} from json_populate_recordset(null::public.${name(table)}, $1::text::json)`;
      if (prefer.includes("merge-duplicates")) {
        const { rows } = await tx.query("select a.attname from pg_index i join pg_attribute a on a.attrelid = i.indrelid and a.attnum = any(i.indkey) where i.indrelid = $1::regclass and i.indisprimary", [`public.${table}`]);
        sql += ` on conflict (${rows.map((r) => name(r.attname)).join(", ")}) do update set ${Object.keys(records[0]).map((c) => `${name(c)} = excluded.${name(c)}`).join(", ")}`;
      }
    } else if (method === "PATCH") {
      values.push(JSON.stringify(body));
      const sets = Object.keys(body).map((c) => `${name(c)} = (json_populate_record(null::public.${name(table)}, $1::text::json)).${name(c)}`);
      sql = `update public.${name(table)} t set ${sets.join(", ")}${build()}`;
    } else sql = `delete from public.${name(table)} t${build()}`;
    if (prefer.includes("ignore-duplicates")) sql += ` on conflict${q.get("on_conflict") ? ` (${q.get("on_conflict").split(",").map(name).join(", ")})` : ""} do nothing`;
    if (!prefer.includes("return=representation")) {
      await tx.query(sql, values);
      return { status: method === "POST" ? 201 : 204, json: "" };
    }
    const { rows } = await tx.query(`with done as (${sql} returning t.*) select coalesce(json_agg(done), '[]')::text as data from done`, values);
    return { status: method === "POST" ? 201 : 200, json: rows[0].data };
  });

  if (answer.json && headers.accept?.includes("vnd.pgrst.object")) {
    const rows = JSON.parse(answer.json);
    if (rows.length !== 1) return reply(406, { code: "PGRST116", message: "Cannot coerce the result to a single JSON object", details: `The result contains ${rows.length} rows`, hint: null });
    answer.json = JSON.stringify(rows[0]);
  }
  reply(answer.status, answer.json, { "content-type": "application/json", ...(answer.count !== undefined && { "content-range": `*/${answer.count}` }) });
}

/* ── Instructor photos ── */

async function storage(path, method, body, token, headers, reply) {
  const key = decodeURIComponent(path.replace(/^\/object\/(public\/)?/, ""));
  if (method === "GET") {
    const photo = photos.get(key);
    return photo ? reply(200, photo.body, { "content-type": photo.type }) : reply(404, { error: "not_found" });
  }
  const [bucket, ...rest] = key.split("/");
  await as(token, (tx) => tx.query("insert into storage.objects (bucket_id, name) values ($1, $2)", [bucket, rest.join("/")]));
  photos.set(key, { type: headers["content-type"], body });
  reply(200, { Key: key, Id: randomUUID() });
}

/* ── The test mailbox ── */

/** Answers like Brevo's sending address, and keeps the emails instead. */
function takeMail(body, key, reply) {
  if (key !== MAIL_KEY) return reply(401, { code: "unauthorized", message: "Key not found" });
  const all = (body.messageVersions ?? [body]).map((v) => ({ ...body, ...v }));
  if (!body.sender?.email || all.some((m) => !m.to?.length || !m.subject || !m.htmlContent)) return reply(400, { code: "missing_parameter", message: "An email needs a sender, a recipient, a subject and a text" });
  if (all.some((m) => m.to[0].email.startsWith("bounce"))) return reply(400, { code: "invalid_parameter", message: "email is not valid in to" });
  for (const m of all) mail.unshift({ id: randomUUID(), to: m.to.map((t) => t.email).join(", "), subject: m.subject, html: m.htmlContent, text: m.textContent, replyTo: m.replyTo?.email, at: Date.now() });
  reply(201, { messageId: randomUUID() });
}

const escape = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const mailbox = () => `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta http-equiv="refresh" content="3"><title>Test mailbox</title>
<style>body{font:17px/1.5 system-ui;margin:0;background:#f6fbfb;color:#0a2a2e}main{max-width:40rem;margin:auto;padding:3rem 1.2rem}h1{font-size:2.4rem;letter-spacing:-.03em;margin:0}article{background:#fff;border:1px solid #cfe3e3;border-radius:1.2rem;padding:1.4rem 1.6rem;margin-top:1.2rem}h2{margin:.2rem 0 1rem;font-size:1.35rem}a{display:inline-block;background:#f8bb4d;color:#2b1c02;font-weight:600;padding:.7rem 1.4rem;border-radius:9rem;text-decoration:none}.used{opacity:.5}b{letter-spacing:.2em;font-size:1.3rem}small{color:#48666a}</style>
<main><h1>Test mailbox</h1><p>Every email from the local site lands here. Nothing is really sent. The school's own login is <strong>${ADMIN_EMAIL}</strong>.</p>
${mail.map((m) => m.html ? `<article><small>To ${escape(m.to)}, ${new Date(m.at).toISOString().slice(11, 16)} GMT</small><h2>${escape(m.subject)}</h2><a href="/mail/${m.id}">Read it</a></article>` : `<article class="${m.used ? "used" : ""}"><small>To ${escape(m.to)}, ${new Date(m.at).toISOString().slice(11, 16)} GMT${m.used ? ", used" : ""}</small><h2>Sign in to Gnosis</h2>${m.used ? "" : `<p><a href="${escape(m.link)}">Tap here to sign in</a></p>`}<p>Or enter this code on the sign-in page: <b>${m.code}</b></p></article>`).join("") || "<article>No emails yet.</article>"}</main></html>`;

export async function startBackend({ fresh = false } = {}) {
  await prepare(fresh);
  const server = createServer(async (req, res) => {
    const reply = (status, data = "", headers = {}) => {
      const raw = typeof data === "string" || Buffer.isBuffer(data);
      res.writeHead(status, { "access-control-allow-origin": req.headers.origin ?? "*", "access-control-allow-headers": req.headers["access-control-request-headers"] ?? "*", "access-control-allow-methods": "*", ...(!raw && { "content-type": "application/json" }), ...headers });
      res.end(status === 204 || req.method === "HEAD" ? undefined : raw ? data : JSON.stringify(data));
    };
    try {
      const url = new URL(req.url, URL_BASE);
      if (req.method === "OPTIONS") return reply(204);
      if (url.pathname === "/") return reply(200, mailbox(), { "content-type": "text/html; charset=utf-8" });
      if (url.pathname === "/mail.json") return reply(200, mail.filter((m) => m.html));
      if (url.pathname.startsWith("/mail/")) {
        const found = mail.find((m) => m.html && m.id === url.pathname.slice(6));
        return found ? reply(200, found.html, { "content-type": "text/html; charset=utf-8", "content-security-policy": "sandbox allow-popups allow-top-navigation-by-user-activation" }) : reply(404, { message: "Not found" });
      }
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const bytes = Buffer.concat(chunks);
      const token = req.headers.authorization?.replace(/^Bearer /i, "") ?? req.headers.apikey;
      if (url.pathname.startsWith("/storage/v1")) return await storage(url.pathname.slice(11), req.method, bytes, token, req.headers, reply);
      const body = bytes.length ? JSON.parse(bytes.toString()) : {};
      if (url.pathname.startsWith("/auth/v1")) return await auth(url.pathname.slice(8), req.method, url, body, token, reply);
      if (url.pathname.startsWith("/rest/v1/")) return await rest(url.pathname.slice(9), req.method, url, body, token, req.headers, reply);
      if (url.pathname === "/v3/smtp/email") return takeMail(body, req.headers["api-key"], reply);
      reply(404, { message: "Not found" });
    } catch (error) {
      console.error(`[local backend] ${req.method} ${req.url}: ${error.message}`);
      reply(error.code === "42501" ? 403 : 400, { code: error.code ?? "", message: error.message, details: null, hint: null });
    }
  });
  await new Promise((ok, no) => server.once("error", no).listen(PORT, "127.0.0.1", ok));
  return server;
}
