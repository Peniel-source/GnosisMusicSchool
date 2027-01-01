import { after } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { FORM_LABELS } from "@/lib/portal/forms";
import { formatDate, formatDateTime } from "@/lib/portal/format";
import { listTeachers } from "@/lib/portal/people";
import { roadmapLabel } from "@/lib/portal/progress";
import { createServiceSupabase } from "@/lib/portal/supabase-server";
import type { Lesson, Profile } from "@/lib/portal/types";
import { getSettings } from "@/lib/settings-server";
import { send, type Mail } from "./send";
import { isEmail, readEmailSettings } from "./settings";

/** What happened on the site, turned into emails. Each runs after the page has answered, so nobody waits for it. */

type Person = Pick<Profile, "id" | "full_name" | "email" | "role" | "teaches_as">;
type LessonFacts = Pick<Lesson, "student_id" | "starts_at" | "instrument" | "instructor"> & { location: string; notes?: string };

const STUDENT_CHOICES = "/portal/lessons#emails", TEACH_CHOICES = "/teach/profile#emails";
const first = (p: Pick<Person, "full_name">) => p.full_name.split(" ")[0] || "there";
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
/** Instructors' names start with a title, so greet them in full. */
const hello = (p: Person) => `Hello ${p.role === "student" ? first(p) : p.full_name || "there"},`;

function later(work: (db: SupabaseClient) => Promise<Mail[]>) {
  after(async () => {
    const db = createServiceSupabase();
    if (!db) return;
    try {
      await send(await work(db), db);
    } catch (e) {
      console.error("Email not prepared:", e instanceof Error ? e.message : e);
    }
  });
}

const people = (db: SupabaseClient) => db.from("profiles").select("id, full_name, email, role, teaches_as").eq("active", true);
async function student(db: SupabaseClient, id: string) {
  return ((await people(db).eq("id", id).maybeSingle()).data as Person | null) ?? null;
}
async function teacher(db: SupabaseClient, slug: string) {
  return slug ? (((await people(db).eq("teaches_as", slug).maybeSingle()).data as Person | null) ?? null) : null;
}
async function namesOf(db: SupabaseClient) {
  const list = await listTeachers(db);
  return (slug: string) => list.find((t) => t.slug === slug)?.name ?? "";
}
async function schoolAddress(db: SupabaseClient) {
  const { data } = await db.from("email_settings").select("data").eq("id", 1).maybeSingle();
  return readEmailSettings(data?.data).schoolTo || (await getSettings()).contact.email;
}

/* ── Website forms ── */

/** Anyone can send a form, so what it can trigger is capped: these share a daily allowance with the sign-in codes. */
const FORM_EMAILS_A_DAY = 50, RECEIPTS_EACH = 2;
const label = (key: string) => key.replace(/[-_]/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase().replace(/^./, (c) => c.toUpperCase());

export function formReceived(form: string, data: Record<string, string>) {
  later(async (db) => {
    const since = new Date(Date.now() - 86400000).toISOString();
    const today = () => db.from("email_log").select("id", { count: "exact", head: true }).gte("at", since);
    const email = (data.email ?? "").toLowerCase();
    const [alerts, receipts, same] = await Promise.all([
      today().eq("kind", "Website form"),
      today().eq("kind", "Confirmation"),
      today().eq("kind", "Confirmation").eq("recipient", email),
    ]);
    const mails: Mail[] = [];
    if ((alerts.count ?? 0) < FORM_EMAILS_A_DAY) {
      const who = (data.firstName ? `${data.firstName} ${data.lastName ?? ""}` : data.name || data.studentName || "someone").trim().slice(0, 80);
      mails.push({
        kind: "Website form", group: "school", to: await schoolAddress(db), replyTo: isEmail(email) ? email : undefined,
        subject: `${FORM_LABELS[form] ?? "Website form"} from ${who}`.replace(/\s+/g, " "),
        heading: `${FORM_LABELS[form] ?? "Website form"} from ${who}`,
        lines: [isEmail(email) ? "This just came in from the website. Reply to this email to answer them." : "This just came in from the website."],
        rows: Object.entries(data).map(([k, v]) => [label(k), v.slice(0, 600)]),
        button: { label: "Open website forms", path: "/admin/forms" },
      });
    }
    // Nothing the sender typed is repeated here, so a form can't be used to send a stranger someone else's words.
    if ((form === "registration" || form === "trial-booking") && isEmail(email) && (receipts.count ?? 0) < FORM_EMAILS_A_DAY && (same.count ?? 0) < RECEIPTS_EACH) {
      const booking = form === "trial-booking";
      mails.push({
        kind: "Confirmation", group: "visitors", to: email,
        subject: booking ? "We got your trial lesson request" : "We got your enrolment",
        heading: booking ? "We got your trial lesson request" : "We got your enrolment",
        lines: [
          booking ? "Thank you. We'll call or WhatsApp you within 24 hours to agree the exact time. Your place isn't booked until then." : "Thank you for enrolling with us. We'll be in touch to agree your lessons and help you get started.",
          "If this wasn't you, you can ignore this email.",
        ],
      });
    }
    return mails;
  });
}

export function profileSuggested(slug: string) {
  later(async (db) => {
    const name = (await namesOf(db))(slug) || "An instructor";
    return [{
      kind: "Profile to approve", group: "school", to: await schoolAddress(db),
      subject: `${name} would like to change their profile`, heading: `${name} would like to change their profile`,
      lines: ["Nothing changes on the website until you approve it."],
      button: { label: "Look at the change", path: `/admin/instructors/${slug}` },
    }];
  });
}

/* ── People ── */

export function welcomed(id: string) {
  later(async (db) => {
    const p = await student(db, id);
    if (!p) return [];
    const place = p.role === "student" ? "Your studio is ready" : p.role === "instructor" ? "Your instructor portal is ready" : "You have access to the control room";
    const what = p.role === "student"
      ? "You'll find your lessons, your roadmap and a place to log your practice."
      : p.role === "instructor" ? "You'll find your students, your calendar and today's lessons." : "You can now run the school's website and portals.";
    return [{
      kind: "Welcome", group: "welcome", essential: true, to: p.email, profile: p.id, once: `welcome:${p.id}`,
      subject: `Welcome to Gnosis. ${place}`, heading: place,
      lines: [hello(p), `${what} Sign in with this email address, ${p.email}. There's no password: we email you a sign-in link each time.`],
      button: { label: "Sign in", path: "/portal/login" },
    }];
  });
}

/** Tells each instructor about the students they were given. */
export function studentsGiven(given: { student_id: string; instrument: string; instructor: string }[]) {
  if (!given.length) return;
  later(async (db) => {
    const mails: Mail[] = [];
    for (const slug of new Set(given.map((g) => g.instructor))) {
      const to = await teacher(db, slug);
      if (!to) continue;
      const mine = given.filter((g) => g.instructor === slug);
      const { data } = await db.from("profiles").select("id, full_name").in("id", [...new Set(mine.map((g) => g.student_id))]);
      const name = (id: string) => data?.find((p) => p.id === id)?.full_name || "A student";
      const count = new Set(mine.map((g) => g.student_id)).size;
      const title = count === 1 ? `${name(mine[0].student_id)} is now your student` : `You have ${count} new students`;
      mails.push({
        kind: "New student", group: "instructors", to: to.email, profile: to.id, subject: title, heading: title,
        lines: [hello(to), "You can see their progress, book lessons and leave practice notes in your portal."],
        rows: mine.map((g) => [name(g.student_id), roadmapLabel(g.instrument)]),
        button: { label: "Open my students", path: "/teach/students" }, choices: TEACH_CHOICES,
      });
    }
    return mails;
  });
}

/** Tells students what they learn from now on, and with whom. */
export function studiesChanged(ids: string[], note = "", essential = false) {
  if (!ids.length) return;
  later(async (db) => {
    const [{ data }, { data: taught }, name] = await Promise.all([
      db.from("profiles").select("id, full_name, email, role, teaches_as, instruments").eq("active", true).in("id", ids),
      db.from("student_instructors").select("student_id, instrument, instructor").in("student_id", ids),
      namesOf(db),
    ]);
    return ((data ?? []) as (Person & { instruments: string[] })[]).map((p) => ({
      kind: "Studies changed", group: "students" as const, essential, to: p.email, profile: p.id,
      subject: "Your lessons have changed", heading: "Your lessons have changed",
      lines: [hello(p), ...(note ? [note] : []), p.instruments.length ? "This is what you learn from now on. Your studio shows it already." : "Your studio shows the change already."],
      rows: p.instruments.map((i): [string, string] => [roadmapLabel(i), name(taught?.find((t) => t.student_id === p.id && t.instrument === i)?.instructor ?? "") || "Instructor to be confirmed"]),
      button: { label: "Open my studio", path: "/portal" }, choices: STUDENT_CHOICES,
    }));
  });
}

/** Tells instructors about a student they no longer teach an instrument. */
export function studentsLeft(left: { student_id: string; instrument: string; instructor: string }[]) {
  if (!left.length) return;
  later(async (db) => {
    const { data } = await db.from("profiles").select("id, full_name").in("id", left.map((l) => l.student_id));
    const mails: Mail[] = [];
    for (const l of left) {
      const to = await teacher(db, l.instructor);
      if (!to) continue;
      const title = `You no longer teach ${data?.find((p) => p.id === l.student_id)?.full_name || "a student"} ${roadmapLabel(l.instrument)}`;
      mails.push({
        kind: "Student left", group: "instructors", to: to.email, profile: to.id, subject: title, heading: title,
        lines: [hello(to), "The school changed this. Their upcoming lessons for it are off your calendar."],
        button: { label: "Open my calendar", path: "/teach/calendar" }, choices: TEACH_CHOICES,
      });
    }
    return mails;
  });
}

/* ── Lessons ── */

const facts = (l: LessonFacts, teacherName: string): [string, string][] =>
  ([["When", formatDateTime(l.starts_at)], ["Lesson", roadmapLabel(l.instrument)], ["Instructor", teacherName], ["Where", l.location], ["Note", l.notes ?? ""]] as [string, string][]).filter(([, v]) => v);

/** To the student, and to the instructor unless they did it themself. */
function lessonMail(lesson: LessonFacts, by: string, kind: string, essential: boolean, write: (student: string, toStudent: boolean) => { title: string; line: string; rows?: [string, string][] }) {
  later(async (db) => {
    const [s, t, name] = await Promise.all([student(db, lesson.student_id), teacher(db, lesson.instructor), namesOf(db)]);
    const { data: anyone } = s ? { data: s } : await db.from("profiles").select("full_name").eq("id", lesson.student_id).maybeSingle();
    return [s, t?.id === by ? null : t].flatMap((p): Mail[] => {
      if (!p) return [];
      const toStudent = p === s;
      const { title, line, rows } = write(anyone?.full_name || "a student", toStudent);
      return [{
        kind, group: toStudent ? "students" : "instructors", essential, to: p.email, profile: p.id, subject: title, heading: title,
        lines: [hello(p), line],
        rows: [...(toStudent ? [] : [["Student", anyone?.full_name ?? ""] as [string, string]]), ...(rows ?? facts(lesson, toStudent ? name(lesson.instructor) : ""))],
        button: toStudent ? { label: "See my lessons", path: "/portal/lessons" } : { label: "Open my calendar", path: "/teach/calendar" },
        choices: toStudent ? STUDENT_CHOICES : TEACH_CHOICES,
      }];
    });
  });
}

const ahead = (l: { starts_at: string }) => new Date(l.starts_at).getTime() > Date.now();

export function lessonsBooked(lessons: LessonFacts[], by: string) {
  const coming = lessons.filter(ahead);
  if (!coming.length) return;
  const [next] = coming, many = coming.length > 1;
  lessonMail(next, by, "Lesson booked", false, (name, toStudent) => ({
    title: toStudent ? (many ? `${coming.length} lessons booked` : `Lesson booked for ${formatDateTime(next.starts_at)}`) : many ? `${coming.length} lessons booked with ${name}` : `Lesson booked with ${name}`,
    line: many ? `Same time every week, from ${formatDate(next.starts_at)} to ${formatDate(coming.at(-1)!.starts_at)}.` : toStudent ? "See you there." : "The school booked this for you.",
  }));
}

export function lessonMoved(before: LessonFacts, after: LessonFacts, by: string) {
  if (!ahead(after) && !ahead(before)) return;
  lessonMail(after, by, "Lesson moved", true, (name, toStudent) => ({
    title: toStudent ? `Your lesson moved to ${formatDateTime(after.starts_at)}` : `${name}'s lesson moved to ${formatDateTime(after.starts_at)}`,
    line: `It was on ${formatDateTime(before.starts_at)}.`,
  }));
}

export function lessonCancelled(lesson: LessonFacts, by: string) {
  if (!ahead(lesson)) return;
  lessonMail(lesson, by, "Lesson cancelled", true, (name, toStudent) => ({
    title: toStudent ? `Your lesson on ${formatDateTime(lesson.starts_at)} is cancelled` : `${name}'s lesson on ${formatDateTime(lesson.starts_at)} is cancelled`,
    line: toStudent ? "Please don't come in for this one. Reply to this email if you'd like another time." : "It is off your calendar.",
  }));
}

export function lessonRestored(lesson: LessonFacts, by: string) {
  if (!ahead(lesson)) return;
  lessonMail(lesson, by, "Lesson back on", true, (name, toStudent) => ({
    title: toStudent ? `Your lesson on ${formatDateTime(lesson.starts_at)} is back on` : `${name}'s lesson on ${formatDateTime(lesson.starts_at)} is back on`,
    line: "It was cancelled before. It now goes ahead as planned.",
  }));
}

/* ── Messages ── */

export function messagePosted(message: { title: string; body: string; instructor?: string | null }) {
  later(async (db) => {
    let query = people(db).eq("role", "student");
    if (message.instructor) {
      const { data } = await db.from("student_instructors").select("student_id").eq("instructor", message.instructor);
      const ids = [...new Set((data ?? []).map((r) => r.student_id as string))];
      if (!ids.length) return [];
      query = query.in("id", ids);
    }
    const from = message.instructor ? (await namesOf(db))(message.instructor) : "the school";
    return (((await query).data ?? []) as Person[]).map((p) => ({
      kind: "Message", group: "students" as const, to: p.email, profile: p.id, subject: message.title, heading: message.title,
      lines: [`A message from ${from || "your instructor"}:`, ...(message.body ? [message.body] : [])],
      button: { label: "Open my studio", path: "/portal" }, choices: STUDENT_CHOICES,
    }));
  });
}

/* ── Every morning ── */

/** Tomorrow's lessons to students, today's to instructors. Running it twice sends nothing twice. */
export async function sendMorning(db: SupabaseClient) {
  const day = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10); // Ghana keeps GMT
  const [today, tomorrow, after] = [day(0), day(1), day(2)];
  const [{ data, error }, { data: active }, name] = await Promise.all([
    db.from("lessons").select("*").eq("status", "scheduled").gte("starts_at", `${today}T00:00:00Z`).lt("starts_at", `${after}T00:00:00Z`).order("starts_at"),
    people(db),
    namesOf(db),
  ]);
  if (error) return { sent: 0, error: error.message };
  const lessons = (data ?? []) as Lesson[], who = (active ?? []) as Person[];
  const time = (l: Lesson) => formatDateTime(l.starts_at).split(", ").at(-1)!;
  const mails: Mail[] = [];
  for (const p of who) {
    if (p.role === "student") {
      const mine = lessons.filter((l) => l.student_id === p.id && l.starts_at >= tomorrow);
      if (!mine.length) continue;
      const title = mine.length === 1 ? `Your lesson is tomorrow at ${time(mine[0])}` : `You have ${mine.length} lessons tomorrow`;
      mails.push({
        kind: "Reminder", group: "reminders", to: p.email, profile: p.id, once: `reminder:${tomorrow}:${p.id}`, subject: title, heading: title,
        lines: [hello(p), "If you can't make it, reply to this email as soon as you can."],
        rows: mine.length === 1 ? facts(mine[0], name(mine[0].instructor)) : mine.map((l) => [time(l), [roadmapLabel(l.instrument), name(l.instructor), l.location].filter(Boolean).join(", ")]),
        button: { label: "See my lessons", path: "/portal/lessons" }, choices: STUDENT_CHOICES,
      });
    } else if (p.teaches_as) {
      const mine = lessons.filter((l) => l.instructor === p.teaches_as && l.starts_at < tomorrow);
      if (!mine.length) continue;
      const title = `${plural(mine.length, "lesson")} today, first at ${time(mine[0])}`;
      mails.push({
        kind: "Today's lessons", group: "reminders", to: p.email, profile: p.id, once: `today:${today}:${p.id}`, subject: title, heading: title,
        lines: [hello(p)],
        rows: mine.map((l) => [time(l), [who.find((s) => s.id === l.student_id)?.full_name || "A student", roadmapLabel(l.instrument), l.location].filter(Boolean).join(", ")]),
        button: { label: "Open today", path: "/teach" }, choices: TEACH_CHOICES,
      });
    }
  }
  const result = await send(mails, db);
  await db.from("email_log").delete().lt("at", new Date(Date.now() - 90 * 86400000).toISOString());
  return result;
}
