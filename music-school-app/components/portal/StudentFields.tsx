import { getInstructors } from "@/lib/instructors-server";
import { roadmapOptions } from "@/lib/portal/progress";
import { Field, inputClass } from "./ui";

/** Name / phone / instrument / instructor inputs shared by the add and edit student forms. */
export default async function StudentFields({
  defaults,
}: {
  defaults?: { full_name?: string; phone?: string; instruments?: string[]; instructor?: string };
}) {
  const instructors = await getInstructors();
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Full name">
          <input name="full_name" required defaultValue={defaults?.full_name} className={inputClass} />
        </Field>
        <Field label="Phone">
          <input name="phone" defaultValue={defaults?.phone} className={inputClass} />
        </Field>
      </div>
      <fieldset>
        <legend className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">Roadmaps</legend>
        <div className="flex flex-wrap gap-2">
          {roadmapOptions.map((r) => (
            <label key={r.slug} className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1.5 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/10">
              <input type="checkbox" name="instruments" value={r.slug} defaultChecked={defaults?.instruments?.includes(r.slug)} className="accent-[var(--primary)]" />
              {r.label}
            </label>
          ))}
        </div>
      </fieldset>
      <Field label="Instructor">
        <select name="instructor" defaultValue={defaults?.instructor ?? ""} className={inputClass}>
          <option value="">Not assigned</option>
          {instructors.map((i) => (
            <option key={i.slug} value={i.slug}>
              {i.name} ({i.instrument})
            </option>
          ))}
        </select>
      </Field>
    </>
  );
}
