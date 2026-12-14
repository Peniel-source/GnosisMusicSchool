export type Role = "student" | "admin";

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  role: Role;
  instruments: string[];
  instructor: string;
  notes: string;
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
}

export interface MilestoneProgress {
  student_id: string;
  instrument: string;
  milestone_key: string;
  completed_at: string;
}
