import ActionForm from "@/components/portal/ActionForm";
import { Field, inputClass } from "@/components/portal/ui";
import { getInstructors } from "@/lib/instructors-server";
import { roadmapOptions } from "@/lib/portal/progress";
import { addLessons } from "./actions";

/** Schedule one lesson, or the same slot weekly for several weeks. */
export default async function LessonForm({
  students,
  fixedStudent,
}: {
  students?: { id: string; full_name: string }[];
  fixedStudent?: { id: string; instruments: string[]; instructor: string };
}) {
  const instructors = await getInstructors();
  return (
    <ActionForm action={addLessons} submitLabel="Add lesson" resetOnSuccess>
      {fixedStudent ? (
        <input type="hidden" name="student_id" value={fixedStudent.id} />
      ) : (
        <Field label="Student">
          <select name="student_id" required className={inputClass} defaultValue="">
            <option value="" disabled>
              Choose a student
            </option>
            {students?.map((s) => (
              <option key={s.id} value={s.id}>
                {s.full_name || "Unnamed student"}
              </option>
            ))}
          </select>
        </Field>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Date and time" hint="Ghana time">
          <input type="datetime-local" name="starts_at" required className={inputClass} />
        </Field>
        <Field label="Repeat weekly for">
          <select name="repeat_weeks" className={inputClass} defaultValue="1">
            {[1, 4, 8, 12].map((n) => (
              <option key={n} value={n}>
                {n === 1 ? "Just once" : `${n} weeks`}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Instrument">
          <select name="instrument" className={inputClass} defaultValue={fixedStudent?.instruments[0] ?? ""}>
            <option value="">Not set</option>
            {roadmapOptions.map((r) => (
              <option key={r.slug} value={r.slug}>
                {r.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Location">
          <select name="location" className={inputClass} defaultValue="Studio">
            <option>Studio</option>
            <option>Home</option>
            <option>Online</option>
          </select>
        </Field>
      </div>
      <Field label="Instructor">
        <select name="instructor" className={inputClass} defaultValue={fixedStudent?.instructor ?? ""}>
          <option value="">Not set</option>
          {instructors.map((i) => (
            <option key={i.slug} value={i.slug}>
              {i.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Note for the student (optional)">
        <input name="notes" maxLength={1000} className={inputClass} placeholder="Bring your exam book" />
      </Field>
    </ActionForm>
  );
}
