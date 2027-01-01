"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import { Loader2 } from "lucide-react";
import { buttonClass, ghostButtonClass } from "./ui";

type State = { error: string | null; ok?: string };

/** A form bound to a server action that shows its error / success message. */
export default function ActionForm({
  action,
  submitLabel,
  resetOnSuccess = false,
  quiet = false,
  className = "space-y-4",
  footerClassName = "space-y-3",
  children,
}: {
  action: (prev: State, formData: FormData) => Promise<State>;
  submitLabel: string;
  resetOnSuccess?: boolean;
  /** An outlined button, for something that is not the main thing to do. */
  quiet?: boolean;
  className?: string;
  footerClassName?: string;
  children: React.ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, { error: null });
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);

  return (
    <form
      ref={ref}
      action={formAction}
      // React empties a form after its action, and puts selects back to their old value. Sending it
      // ourselves keeps what was typed, both after saving and when something has to be corrected.
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => formAction(data));
      }}
      className={className}
    >
      {children}
      <div className={footerClassName}>
        {state.error && <p className="text-sm text-red-600 dark:text-red-400">{state.error}</p>}
        {state.ok && <p className="text-sm text-primary">{state.ok}</p>}
        <button type="submit" disabled={pending} className={quiet ? ghostButtonClass : buttonClass}>
          {pending && <Loader2 className="w-4 h-4 animate-spin" />}
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
