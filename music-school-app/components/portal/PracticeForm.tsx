"use client";

import { useActionState, useEffect, useRef } from "react";
import { Loader2, Plus } from "lucide-react";
import { buttonClass, Field, inputClass } from "./ui";

type State = { error: string | null; ok?: boolean };

export default function PracticeForm({
  action,
  today,
  instruments,
}: {
  action: (prev: State, formData: FormData) => Promise<State>;
  today: string;
  instruments: { slug: string; label: string }[];
}) {
  const [state, formAction, pending] = useActionState(action, { error: null });
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Date">
          <input type="date" name="practiced_on" defaultValue={today} max={today} required className={inputClass} />
        </Field>
        <Field label="Minutes">
          <input type="number" name="minutes" min={1} max={600} defaultValue={30} required className={inputClass} />
        </Field>
      </div>
      {instruments.length > 1 && (
        <Field label="Instrument">
          <select name="instrument" className={inputClass}>
            {instruments.map((i) => (
              <option key={i.slug} value={i.slug}>
                {i.label}
              </option>
            ))}
          </select>
        </Field>
      )}
      {instruments.length === 1 && <input type="hidden" name="instrument" value={instruments[0].slug} />}
      <Field label="What did you work on?">
        <textarea name="notes" rows={3} maxLength={1000} className={inputClass} placeholder="Scales in G, first page of my exam piece..." />
      </Field>
      {state.error && <p className="text-sm text-red-600 dark:text-red-400">{state.error}</p>}
      {state.ok && <p className="text-sm text-primary">Saved to your practice log.</p>}
      <button type="submit" disabled={pending} className={`${buttonClass} w-full`}>
        {pending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
        Add entry
      </button>
    </form>
  );
}
