import type { Teacher } from "@/lib/portal/people";
import { roadmapOptions } from "@/lib/portal/progress";
import { Field, inputClass } from "./ui";

/** Name, phone, and instruments with who teaches each. Shared by the add and edit student forms. */
export default function StudentFields({
  teachers,
  defaults,
}: {
  teachers: Teacher[];
  defaults?: { full_name?: string; phone?: string; instruments?: string[]; /** Instrument to instructor. */ taughtBy?: Record<string, string> };
}) {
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
        <legend className="mb-1.5 block text-sm font-medium text-foreground">Instruments, and who teaches each</legend>
        <div className="divide-y divide-border rounded-xl border border-border bg-background">
          {roadmapOptions.map((r) => {
            const theirs = teachers.filter((t) => t.roadmaps.includes(r.slug));
            const others = teachers.filter((t) => !t.roadmaps.includes(r.slug));
            const option = (t: Teacher) => <option key={t.slug} value={t.slug}>{t.name}</option>;
            return (
              <div key={r.slug} className="group grid min-h-12 items-center gap-x-3 px-3.5 py-1.5 sm:grid-cols-[1fr_1.35fr]">
                <label className="flex items-center gap-2.5 py-1 text-sm group-has-[input:checked]:font-semibold">
                  <input type="checkbox" name="instruments" value={r.slug} defaultChecked={defaults?.instruments?.includes(r.slug)} className="h-4 w-4 accent-[var(--primary)]" />
                  {r.label}
                </label>
                <select name={`teacher:${r.slug}`} aria-label={`Who teaches ${r.label}`} defaultValue={defaults?.taughtBy?.[r.slug] ?? ""} className="hidden w-full rounded-lg border border-border bg-surface px-2.5 py-1.5 text-sm group-has-[input:checked]:block">
                  <option value="">No instructor yet</option>
                  {theirs.length > 0 && <optgroup label={`Teaches ${r.label}`}>{theirs.map(option)}</optgroup>}
                  <optgroup label="Other instructors">{others.map(option)}</optgroup>
                </select>
              </div>
            );
          })}
        </div>
      </fieldset>
    </>
  );
}
