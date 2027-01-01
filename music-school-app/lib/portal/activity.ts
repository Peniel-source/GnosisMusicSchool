import { formatDateTime } from "./format";
import { roadmapLabel } from "./progress";
import { FORM_LABELS } from "./forms";

/** A row of the activity table, written by the triggers in supabase/staff.sql. */
export interface Activity {
  id: number;
  at: string;
  actor_id: string | null;
  actor_name: string;
  actor_role: string;
  subject: string;
  verb: "added" | "changed" | "removed";
  about: string;
  student_id: string | null;
  detail: { fields?: string[]; starts_at?: string; instrument?: string; status?: string; instructor?: string; milestone?: string; role?: string; active?: boolean; form?: string };
}

const WORDS: Record<string, string> = { full_name: "name", phone: "phone", instruments: "instruments", email: "email", role: "access", teaches_as: "linked instructor", visible: "visibility", card_image: "photo", image: "photo", image_position: "photo", short_name: "name", sort_order: "order", instrument: "label", bio: "bio", tags: "highlights", teaches: "trial lessons", roadmaps: "roadmaps", name: "name" };
const fieldList = (fields: string[] = []) => [...new Set(fields.map((f) => WORDS[f] ?? f.replaceAll("_", " ")))].join(", ");

/** What happened, in a sentence that follows the person's name. */
export function describe(a: Activity): string {
  const d = a.detail, who = a.about || "someone", fields = d.fields ?? [];
  const instrument = d.instrument ? roadmapLabel(d.instrument) : "";
  const lesson = `${who}'s ${instrument ? `${instrument} ` : ""}lesson${d.starts_at ? ` on ${formatDateTime(d.starts_at)}` : ""}`;
  switch (a.subject) {
    case "lessons":
      if (a.verb === "added") return `booked ${lesson}`;
      if (a.verb === "removed") return `removed ${lesson}`;
      if (fields.includes("status")) return d.status === "attended" ? `marked ${who} present, ${lesson.slice(who.length + 3)}` : d.status === "absent" ? `marked ${who} absent, ${lesson.slice(who.length + 3)}` : d.status === "cancelled" ? `cancelled ${lesson}` : `cleared the attendance for ${lesson}`;
      if (fields.includes("instructor")) return `gave ${lesson} to another instructor`;
      if (fields.includes("starts_at")) return `moved ${who}'s ${instrument ? `${instrument} ` : ""}lesson to ${d.starts_at ? formatDateTime(d.starts_at) : "another time"}`;
      return `wrote a note on ${lesson}`;
    case "profiles": {
      const kind = d.role === "admin" ? "super admin" : d.role === "instructor" ? "instructor" : "student";
      if (a.verb === "added") return `added a login for ${who}`;
      if (a.verb === "removed") return `removed ${who}`;
      if (fields.includes("role")) return `made ${who} ${kind === "student" ? "a student" : kind === "instructor" ? "an instructor" : "a super admin"}`;
      if (fields.includes("active")) return d.active ? `let ${who} back in` : `paused ${who}`;
      return `changed ${who}'s ${fieldList(fields)}`;
    }
    case "student_instructors":
      return a.verb === "removed" ? `took ${who} off ${d.instructor ?? "their instructor"} for ${instrument}` : `gave ${who} to ${d.instructor ?? "an instructor"} for ${instrument}`;
    case "student_notes":
      return a.verb === "removed" ? `deleted a private note about ${who}` : `wrote a private note about ${who}`;
    case "milestone_progress":
      return `${a.verb === "removed" ? "unticked" : "ticked"} “${d.milestone?.replace(/^\d+:/, "") ?? "a milestone"}” for ${who}${instrument ? `, ${instrument}` : ""}`;
    case "announcements":
      return `${a.verb === "removed" ? "deleted" : "posted"} the message “${who}”`;
    case "availability":
      if (who === a.actor_name) return `${a.verb === "removed" ? "removed" : "added"} free hours`;
      return `${a.verb === "removed" ? "removed" : "added"} free hours for ${who}`;
    case "instructor_edits":
      if (who === a.actor_name) return a.verb === "removed" ? "took back their profile change" : "suggested a change to their profile";
      if (a.verb === "removed") return `closed the suggested profile change for ${who}`;
      return fields.includes("declined") && a.actor_role === "admin" ? `declined the profile change for ${who}` : `suggested a profile change for ${who}`;
    case "instructors":
      return a.verb === "changed" ? `changed ${who}'s public profile: ${fieldList(fields)}` : `${a.verb} the instructor ${who}`;
    case "site_settings":
      return "changed the website settings";
    case "form_submissions":
      return a.verb === "removed" ? `deleted a website form (${FORM_LABELS[d.form ?? ""] ?? "message"})` : `marked a website form as ${d.status === "handled" ? "handled" : "new"} (${FORM_LABELS[d.form ?? ""] ?? "message"})`;
    default:
      return `${a.verb} ${a.subject.replaceAll("_", " ")}`;
  }
}

/** Lesson changes made in one go, such as four weekly bookings or a handover, belong on one line. */
function batch(a: Activity) {
  if (a.subject !== "lessons") return null;
  const handover = a.verb === "changed" && a.detail.fields?.includes("instructor") && !a.detail.fields.includes("status");
  if (a.verb !== "added" && !handover) return null;
  return [a.actor_id, a.verb, handover ? "" : a.student_id, a.at.slice(0, 16)].join("|");
}

export interface Line {
  first: Activity;
  text: string;
}

export function toLines(rows: Activity[]): Line[] {
  const groups: { key: string | null; rows: Activity[] }[] = [];
  for (const row of rows) {
    const key = batch(row), last = groups.at(-1);
    if (key && last?.key === key) last.rows.push(row);
    else groups.push({ key, rows: [row] });
  }
  return groups.map(({ rows: [first, ...more] }) => ({
    first: more.length && first.verb === "changed" ? { ...first, student_id: null } : first,
    text: !more.length ? describe(first) : first.verb === "added" ? `booked ${more.length + 1} lessons for ${first.about}` : `gave ${more.length + 1} lessons to another instructor`,
  }));
}
