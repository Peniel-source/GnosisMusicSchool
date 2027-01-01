export type Role = "student" | "instructor" | "admin";

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  role: Role;
  instruments: string[];
  /** For staff logins: the instructor they are on the website. */
  teaches_as: string | null;
  active: boolean;
  created_at: string;
}

export interface PracticeLog {
  id: string;
  student_id: string;
  practiced_on: string;
  minutes: number;
  instrument: string;
  notes: string;
  created_at: string;
}

export type LessonStatus = "scheduled" | "attended" | "absent" | "cancelled";
export type LessonLocation = "Studio" | "Home" | "Online";

export interface Lesson {
  id: string;
  student_id: string;
  starts_at: string;
  instrument: string;
  instructor: string;
  location: LessonLocation;
  status: LessonStatus;
  notes: string;
  created_at: string;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  created_at: string;
  /** Set when it is only for one instructor's students. */
  instructor?: string | null;
}

/** Who teaches a student on one instrument. */
export interface Assignment {
  student_id: string;
  instrument: string;
  instructor: string;
}

export interface StudentNote {
  id: string;
  student_id: string;
  author_id: string | null;
  author_name: string;
  body: string;
  office_only: boolean;
  created_at: string;
}

/** A weekly slot an instructor is free to teach. Times are minutes after midnight. */
export interface Slot {
  id: string;
  instructor: string;
  weekday: number;
  starts: number;
  ends: number;
}

export interface MilestoneProgress {
  student_id: string;
  instrument: string;
  milestone_key: string;
  completed_at: string;
}

/** What a form's server action answers with. */
export type FormState = { error: string | null; ok?: string };
