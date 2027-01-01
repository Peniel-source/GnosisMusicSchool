import ActionForm from "@/components/portal/ActionForm";
import { Field, inputClass } from "@/components/portal/ui";
import type { Teacher } from "@/lib/portal/people";
import { roadmapOptions } from "@/lib/portal/progress";
import { addLessons } from "@/lib/portal/staff-actions";

/**
 * Schedule one lesson, or the same slot weekly for several weeks. Instructors
 * pick from `mine`, their students with the instrument they teach each.
 */
export default function LessonForm({
  students,
  fixedStudent,
  teachers,
  mine,
}: {
  students?: { id: string; full_name: string }[];
  fixedStudent?: { id: string; instruments: string[] };
  teachers?: Teacher[];
  mine?: { value: string; label: string }[];
}) {
  return (
    <ActionForm action={addLessons} submitLabel="Add lesson" resetOnSuccess>
      {mine && mine.length === 1 && <input type="hidden" name="lesson_for" value={mine[0].value} />}
      {mine && mine.length > 1 && (
        <Field label="Lesson for">
          <select name="lesson_for" required className={inputClass} defaultValue="">
            <option value="" disabled>Choose a student</option>
            {mine.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
        </Field>
      )}
      {fixedStudent && <input type="hidden" name="student_id" value={fixedStudent.id} />}
      {students && (
        <Field label="Student">
          <select name="student_id" required className={inputClass} defaultValue="">
            <option value="" disabled>Choose a student</option>
            {students.map((s) => <option key={s.id} value={s.id}>{s.full_name || "Unnamed student"}</option>)}
          </select>
        </Field>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Date and time" hint="Ghana time">
          <input type="datetime-local" name="starts_at" required className={inputClass} />
        </Field>
        <Field label="Repeat weekly for">
          <select name="repeat_weeks" className={inputClass} defaultValue="1">
            {[1, 4, 8, 12].map((n) => <option key={n} value={n}>{n === 1 ? "Just once" : `${n} weeks`}</option>)}
          </select>
        </Field>
        {!mine && (
          <Field label="Instrument">
            <select key={fixedStudent?.instruments.join()} name="instrument" className={inputClass} defaultValue={fixedStudent?.instruments[0] ?? ""}>
              {!fixedStudent?.instruments.length && <option value="">{fixedStudent ? "Not set" : "The one they learn"}</option>}
              {roadmapOptions.filter((r) => !fixedStudent || fixedStudent.instruments.includes(r.slug)).map((r) => <option key={r.slug} value={r.slug}>{r.label}</option>)}
            </select>
          </Field>
        )}
        <Field label="Location">
          <select name="location" className={inputClass} defaultValue="Studio">
            <option>Studio</option>
            <option>Home</option>
            <option>Online</option>
          </select>
        </Field>
      </div>
      {teachers && (
        <Field label="Instructor">
          <select name="instructor" className={inputClass} defaultValue="">
            <option value="">Their usual instructor</option>
            {teachers.map((t) => <option key={t.slug} value={t.slug}>{t.name}</option>)}
          </select>
        </Field>
      )}
      <Field label="Note for the student (optional)">
        <input name="notes" maxLength={1000} className={inputClass} placeholder="Bring your exam book" />
      </Field>
    </ActionForm>
  );
}
