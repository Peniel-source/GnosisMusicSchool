/** Groups of emails a super admin can switch off under Control room > Emails. */
export const EMAIL_GROUPS = [
  ["school", "To the school", "New enrolments, trial bookings, contact messages, RSVPs, and instructor profiles to approve."],
  ["visitors", "Confirmation to visitors", "Tells them their enrolment or booking request arrived."],
  ["welcome", "Welcome", "The sign-in address, for each new student or instructor."],
  ["instructors", "To instructors", "New students, and lessons the school booked, moved or cancelled."],
  ["students", "To students", "Lessons booked, moved or cancelled, and new messages."],
  ["reminders", "Every morning", "Students are reminded of tomorrow's lessons. Instructors get today's list."],
] as const;

export type EmailGroup = (typeof EMAIL_GROUPS)[number][0];

export interface EmailSettings {
  /** Where the school's own emails go. Empty means the contact email in Settings. */
  schoolTo: string;
  on: Record<EmailGroup, boolean>;
}

export function readEmailSettings(data: unknown): EmailSettings {
  const d = (data ?? {}) as { schoolTo?: unknown; on?: Record<string, unknown> };
  return {
    schoolTo: typeof d.schoolTo === "string" ? d.schoolTo : "",
    on: Object.fromEntries(EMAIL_GROUPS.map(([g]) => [g, d.on?.[g] !== false])) as EmailSettings["on"],
  };
}

export const isEmail = (value: string) => value.length <= 200 && /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]+$/.test(value);
