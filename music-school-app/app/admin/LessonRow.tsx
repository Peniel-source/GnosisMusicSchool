import Link from "next/link";
import StatusButtons from "@/components/portal/StatusButtons";
import DeleteButton from "@/components/portal/DeleteButton";
import { StatusBadge } from "@/components/portal/ui";
import { roadmapLabel } from "@/lib/portal/progress";
import { formatDateTime } from "@/lib/portal/format";
import { getInstructors } from "@/lib/instructors-server";
import type { Lesson } from "@/lib/portal/types";
import { deleteLesson, setLessonStatus } from "./actions";

export type LessonWithStudent = Lesson & { student?: { full_name: string } | null };

/** One lesson with attendance buttons, used on the overview, lessons and student pages. */
export default async function LessonRow({ lesson, showStudent = true }: { lesson: LessonWithStudent; showStudent?: boolean }) {
  const instructor = (await getInstructors()).find((i) => i.slug === lesson.instructor)?.shortName;
  return (
    <li className="py-3 flex flex-wrap items-center gap-x-4 gap-y-2">
      <span className="font-medium text-foreground min-w-44">{formatDateTime(lesson.starts_at)}</span>
      <span className="flex-1 min-w-48 text-sm text-muted-foreground">
        {showStudent && lesson.student && (
          <Link href={`/admin/students/${lesson.student_id}`} className="font-semibold text-foreground hover:text-primary mr-2">
            {lesson.student.full_name || "Unnamed student"}
          </Link>
        )}
        {[roadmapLabel(lesson.instrument), instructor, lesson.location].filter(Boolean).join(" · ")}
      </span>
      <StatusBadge status={lesson.status} />
      <StatusButtons status={lesson.status} onChange={setLessonStatus.bind(null, lesson.id)} />
      <DeleteButton action={deleteLesson.bind(null, lesson.id)} label="Delete lesson" />
      {lesson.notes && <p className="basis-full text-sm text-muted-foreground">{lesson.notes}</p>}
    </li>
  );
}
