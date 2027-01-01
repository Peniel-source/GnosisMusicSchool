import Link from "next/link";
import ActionForm from "@/components/portal/ActionForm";
import StatusButtons from "@/components/portal/StatusButtons";
import DeleteButton from "@/components/portal/DeleteButton";
import { Field, inputClass, StatusBadge } from "@/components/portal/ui";
import { roadmapLabel } from "@/lib/portal/progress";
import { formatDateTime, isoToGhanaLocal } from "@/lib/portal/format";
import type { Teacher } from "@/lib/portal/people";
import type { Lesson } from "@/lib/portal/types";
import { deleteLesson, setLessonStatus, updateLesson } from "@/lib/portal/staff-actions";

export type LessonWithStudent = Lesson & { student?: { full_name: string } | null };

/** One lesson with attendance buttons, and a fold-out to move it or change its note. */
export default function LessonRow({
  lesson,
  teachers = [],
  base = "/admin",
  showStudent = true,
  locked = false,
}: {
  lesson: LessonWithStudent;
  /** Names the instructor. Leave out on an instructor's own pages. */
  teachers?: Teacher[];
  base?: "/admin" | "/teach";
  showStudent?: boolean;
  /** Another instructor's lesson: shown, but not theirs to change. */
  locked?: boolean;
}) {
  const instructor = teachers.find((t) => t.slug === lesson.instructor)?.shortName;
  return (
    <li className="py-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="min-w-44 font-medium text-foreground">{formatDateTime(lesson.starts_at)}</span>
        <span className="min-w-40 flex-1 text-sm text-muted-foreground">
          {showStudent && (
            <Link href={`${base}/students/${lesson.student_id}`} className="mr-2 font-semibold text-foreground hover:text-primary">
              {lesson.student?.full_name || "Former student"}
            </Link>
          )}
          {[lesson.instrument && roadmapLabel(lesson.instrument), instructor, lesson.location].filter(Boolean).join(", ")}
        </span>
        <StatusBadge status={lesson.status} />
        {!locked && <StatusButtons status={lesson.status} onChange={setLessonStatus.bind(null, lesson.id)} />}
      </div>
      {lesson.notes && <p className="mt-1.5 text-sm text-foreground/80">{lesson.notes}</p>}
      {!locked && (
        <details className="group mt-1.5">
          <summary className="inline-block cursor-pointer list-none rounded text-sm font-medium text-primary hover:underline [&::-webkit-details-marker]:hidden">
            {lesson.notes ? "Move, or edit the note" : "Move, or add a note"}
          </summary>
          <div className="mt-3 rounded-xl bg-muted/50 p-4">
            <ActionForm action={updateLesson.bind(null, lesson.id)} submitLabel="Save" className="grid gap-3 sm:grid-cols-[13rem_1fr]" footerClassName="sm:col-span-2 flex flex-wrap items-center gap-3">
              <Field label="Date and time">
                <input type="datetime-local" name="starts_at" required defaultValue={isoToGhanaLocal(lesson.starts_at)} className={inputClass} />
              </Field>
              <Field label="Note the student sees">
                <input name="notes" maxLength={1000} defaultValue={lesson.notes} placeholder="Practise the left hand slowly" className={inputClass} />
              </Field>
            </ActionForm>
            {(base === "/admin" || lesson.status === "scheduled") && (
              <p className="mt-3 flex items-center gap-1 text-sm text-muted-foreground">
                Remove this lesson <DeleteButton action={deleteLesson.bind(null, lesson.id)} label="Delete lesson" />
              </p>
            )}
          </div>
        </details>
      )}
    </li>
  );
}
