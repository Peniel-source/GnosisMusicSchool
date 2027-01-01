/**
 * Checks who can see and change what, on a throwaway database in memory built
 * from the files in supabase/. Signs in as each kind of person and tries both
 * what they should and what they should not be able to do.
 *
 *   npm run test:rules
 */
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { PLATFORM, SQL_FILES } from "./local-backend.mjs";

const sql = (file) => readFileSync(new URL(`../supabase/${file}`, import.meta.url), "utf8");
const db = await PGlite.create();
await db.exec(PLATFORM);

let failed = 0, passed = 0;
function check(what, ok, got) {
  if (ok) passed++;
  else { failed++; console.log(`  FAILED  ${what}${got === undefined ? "" : `  (got ${JSON.stringify(got)})`}`); }
}

// A school that was set up before staff.sql existed.
for (const f of SQL_FILES.slice(0, 3)) await db.exec(sql(f));
const person = async (name, meta = {}) => (await db.query("insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id", [`${name}@x.test`, { full_name: name, ...meta }])).rows[0].id;
const boss = await person("Boss"), ama = await person("Ama", { instruments: ["piano", "drums"], instructor: "elijah-opoku" }), kofi = await person("Kofi", { instruments: ["drums"], instructor: "kojo-branham" }), esi = await person("Esi", { instruments: ["saxophone"] });
await db.query("update profiles set role = 'admin' where id = $1", [boss]);
await db.query("update profiles set notes = 'Owes fees' where id = $1", [ama]);

for (const f of SQL_FILES) await db.exec(sql(f));
for (const f of SQL_FILES) await db.exec(sql(f)); // and again: must change nothing

const all = async (q, v) => (await db.query(q, v)).rows;
check("old private note is moved once", (await all("select * from student_notes where body = 'Owes fees' and office_only")).length === 1);
check("old notes column is emptied", (await all("select 1 from profiles where notes <> ''")).length === 0);
const assigned = await all("select instrument, instructor from student_instructors where student_id = $1", [ama]);
check("one old instructor becomes the one for the instrument they teach", assigned.length === 1 && assigned[0].instrument === "piano", assigned);

const elijah = await person("Elijah"), kojo = await person("Kojo");
await db.query("update profiles set role = 'instructor', teaches_as = 'elijah-opoku' where id = $1", [elijah]);
await db.query("update profiles set role = 'instructor', teaches_as = 'kojo-branham' where id = $1", [kojo]);
await db.query("insert into student_instructors values ($1, 'drums', 'kojo-branham')", [ama]);
const lesson = async (who, instrument, instructor, when = "now() + interval '1 day'") => (await db.query(`insert into lessons (student_id, starts_at, instrument, instructor) values ($1, ${when}, $2, $3) returning id`, [who, instrument, instructor])).rows[0].id;
const amaPiano = await lesson(ama, "piano", "elijah-opoku"), kofiDrums = await lesson(kofi, "drums", "kojo-branham");
await db.query("insert into practice_logs (student_id, minutes) values ($1, 20), ($2, 30)", [ama, kofi]);
await db.query("insert into form_submissions (form_name) values ('contact')");
await db.query("insert into announcements (title) values ('Everyone')");

/** Runs one statement as someone. Returns its rows, or the error code. */
async function as(id, q, v = []) {
  try {
    return await db.transaction(async (tx) => {
      await tx.query("select set_config('request.jwt.claims', $1, true)", [id ? JSON.stringify({ sub: id }) : ""]);
      await tx.exec(`set local role ${id ? "authenticated" : "anon"}`);
      return (await tx.query(q, v)).rows;
    });
  } catch (e) {
    return e.code ?? e.message;
  }
}
const sees = async (what, id, table, n, where = "true") => { const r = await as(id, `select * from ${table} where ${where}`); check(what, Array.isArray(r) && r.length === n, Array.isArray(r) ? r.length : r); };
const refused = async (what, id, q, v) => { const r = await as(id, q, v); check(what, r === "42501" || r === "23514" || (Array.isArray(r) && r.length === 0), r); };
const allowed = async (what, id, q, v) => { const r = await as(id, q, v); check(what, Array.isArray(r) && r.length > 0, r); return r; };

// ── Instructor: reads ──
await sees("instructor sees their student and themselves only", elijah, "profiles", 2);
await sees("instructor sees only their students' practice", elijah, "practice_logs", 1);
await sees("instructor sees no one else's lessons", elijah, "lessons", 0, `id = '${kofiDrums}'`);
await sees("instructor never sees website forms", elijah, "form_submissions", 0);
await sees("instructor never sees office notes", elijah, "student_notes", 0);
await sees("instructor never sees the activity log", elijah, "activity", 0);
// ── Instructor: writes ──
const book = "insert into lessons (student_id, starts_at, instrument, instructor) values ($1, now() + interval '2 days', $2, $3) returning id";
const mine = await allowed("instructor books their student", elijah, book, [ama, "piano", "elijah-opoku"]);
await refused("instructor can't book someone else's student", elijah, book, [kofi, "drums", "elijah-opoku"]);
await refused("instructor can't book an instrument they don't teach that student", elijah, book, [ama, "drums", "elijah-opoku"]);
await refused("instructor can't book as another instructor", elijah, book, [ama, "piano", "kojo-branham"]);
await allowed("instructor marks attendance", elijah, "update lessons set status = 'attended' where id = $1 returning id", [amaPiano]);
await refused("instructor can't mark another's lesson", elijah, "update lessons set status = 'attended' where id = $1 returning id", [kofiDrums]);
await refused("instructor can't turn a lesson into another student's", elijah, "update lessons set student_id = $1 where id = $2 returning id", [kofi, amaPiano]);
await refused("instructor can't delete a lesson already marked", elijah, "delete from lessons where id = $1 returning id", [amaPiano]);
await allowed("instructor removes an upcoming lesson", elijah, "delete from lessons where id = $1 returning id", [mine[0].id]);
await refused("instructor can't delete a student", elijah, "delete from profiles where id = $1 returning id", [ama]);
await refused("instructor can't edit a student", elijah, "update profiles set full_name = 'x' where id = $1 returning id", [ama]);
await refused("instructor can't make themselves super admin", elijah, "update profiles set role = 'admin' where id = $1 returning id", [elijah]);
await refused("instructor can't take a student", elijah, "insert into student_instructors values ($1, 'drums', 'elijah-opoku') returning student_id", [esi]);
const tick = "insert into milestone_progress (student_id, instrument, milestone_key) values ($1, $2, $3) returning student_id";
await allowed("instructor ticks a milestone on their instrument", elijah, tick, [ama, "piano", "1:a"]);
await refused("instructor can't tick another instrument", elijah, tick, [ama, "drums", "1:a"]);
await refused("instructor can't change the public profile directly", elijah, "update instructors set bio = 'x' where slug = 'elijah-opoku' returning slug");
await allowed("instructor suggests a profile change", elijah, "insert into instructor_edits (instructor, changes) values ('elijah-opoku', '{\"bio\":\"New\"}') returning instructor");
await refused("instructor can't suggest for someone else", elijah, "insert into instructor_edits (instructor, changes) values ('kojo-branham', '{}') returning instructor");
await refused("instructor can't set another's hours", elijah, "insert into availability (instructor, weekday, starts, ends) values ('kojo-branham', 1, 540, 600) returning id");
await refused("instructor can't change site settings", elijah, "update site_settings set data = '{}' returning id");
await refused("instructor can't upload into another's folder", elijah, "insert into storage.objects (bucket_id, name) values ('instructor-photos', 'kojo-branham/a.jpg') returning id");
// ── Notes ──
const note = "insert into student_notes (student_id, author_id, body, office_only) values ($1, $2, 'Good ear', $3) returning id";
check("instructor writes a teaching note", !(typeof (await as(elijah, "insert into student_notes (student_id, author_id, body) values ($1, $2, 'Good ear')", [ama, elijah])) === "string"));
await refused("instructor can't write an office note", elijah, note, [ama, elijah, true]);
await as(elijah, "insert into student_notes (student_id, author_id, author_name, body) values ($1, $2, 'Boss', 'Forged')", [ama, boss]);
check("a note is signed by whoever wrote it", (await all("select author_name from student_notes where body = 'Forged'"))[0]?.author_name === "Elijah");
await db.query("delete from student_notes where body = 'Forged'");
await sees("the student's other instructor sees teaching notes", kojo, "student_notes", 1);
await sees("the student sees no notes at all", ama, "student_notes", 0);
// ── Announcements ──
await allowed("instructor posts to their students", elijah, "insert into announcements (title, instructor, created_by) values ('Piano only', 'elijah-opoku', $1) returning id", [elijah]);
await refused("instructor can't post to the whole school", elijah, "insert into announcements (title, created_by) values ('x', $1) returning id", [elijah]);
await sees("their student sees it", ama, "announcements", 2);
await sees("other students don't", kofi, "announcements", 1);
// ── Student ──
await sees("student sees only themselves", ama, "profiles", 1);
await sees("student sees only their lessons", ama, "lessons", 1);
await refused("student can't promote themselves", ama, "update profiles set role = 'admin' where id = $1 returning id", [ama]);
await refused("student can't book", ama, book, [ama, "piano", "elijah-opoku"]);
await allowed("student ticks their own milestone", ama, tick, [ama, "piano", "1:b"]);
await refused("student can't tick for someone else", ama, tick, [kofi, "drums", "1:b"]);
// ── Visitors ──
for (const t of ["profiles", "lessons", "student_notes", "student_instructors", "activity", "availability", "instructor_edits", "announcements", "form_submissions"]) {
  const r = await as(null, `select * from ${t}`);
  check(`visitor can't read ${t}`, r === "42501" || (Array.isArray(r) && !r.length), r);
}
await sees("visitor reads public settings", null, "site_settings", 1);
// ── Switches ──
await allowed("super admin turns switches off", boss, `update site_settings set data = '{"studentsCanTick":false,"instructorsCanBook":false}' returning id`);
await refused("student can't tick when that is off", ama, tick, [ama, "piano", "1:c"]);
await refused("instructor can't book when that is off", elijah, book, [ama, "piano", "elijah-opoku"]);
await allowed("instructor still ticks", elijah, tick, [ama, "piano", "1:d"]);
// ── Super admin ──
await sees("super admin sees everyone", boss, "profiles", 6);
await refused("the last super admin can't be demoted", boss, "update profiles set role = 'student' where id = $1 returning id", [boss]);
await refused("or paused", boss, "update profiles set active = false where id = $1 returning id", [boss]);
await refused("or deleted", boss, "delete from profiles where id = $1 returning id", [boss]);
await refused("nobody edits the log", boss, "update activity set actor_name = 'x' returning id");
await refused("nobody clears the log", boss, "delete from activity returning id");
const log = await as(boss, "select subject, verb, actor_name, about, detail from activity order by id");
check("staff changes are logged with who and whom", log.some((a) => a.subject === "lessons" && a.verb === "changed" && a.actor_name === "Elijah" && a.about === "Ama" && a.detail.status === "attended"), log);
check("students' own ticks are not logged", !log.some((a) => a.actor_name === "Ama"));
check("note text is never logged", !JSON.stringify(log).includes("Good ear"));
// ── Emails ──
await db.query("insert into email_log (kind, recipient, once_key) values ('Reminder', 'ama@x.test', 'reminder:1')");
await sees("super admin reads the email log", boss, "email_log", 1);
await sees("student never sees the email log", ama, "email_log", 0);
await sees("instructor never sees it", elijah, "email_log", 0);
await refused("nobody writes to it from the site", boss, "delete from email_log returning id");
await refused("visitor can't read email settings", null, "select * from email_settings");
await sees("student can't either", ama, "email_settings", 0);
await refused("instructor can't change them", elijah, "update email_settings set data = '{}' returning id");
await allowed("super admin can", boss, `update email_settings set data = '{"schoolTo":"x@x.test"}' returning id`);
await allowed("student turns updates off", ama, "insert into email_preferences values ($1, false) returning updates", [ama]);
await refused("but not for someone else", ama, "insert into email_preferences values ($1, false) returning updates", [kofi]);
await sees("and sees only their own choice", kofi, "email_preferences", 0);
check("one email per key", (await all("insert into email_log (kind, recipient, once_key) values ('Reminder', 'ama@x.test', 'reminder:1') on conflict (once_key) do nothing returning id")).length === 0);
// ── Pausing ──
await allowed("super admin pauses an instructor", boss, "update profiles set active = false where id = $1 returning id", [elijah]);
await sees("a paused instructor loses their students at once", elijah, "profiles", 1);
await sees("and their lessons", elijah, "lessons", 0);
await allowed("super admin adds another", boss, "update profiles set role = 'admin' where id = $1 returning id", [kojo]);
await allowed("then the first can step down", boss, "update profiles set active = false where id = $1 returning id", [boss]);
await sees("a paused super admin sees only themselves", boss, "profiles", 1);

console.log(`${passed} checks passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
