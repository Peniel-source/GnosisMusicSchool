"use client";

import { useActionState, useEffect, useRef } from "react";
import { Loader2 } from "lucide-react";
import { buttonClass } from "./ui";

type State = { error: string | null; ok?: string };

/** A form bound to a server action that shows its error / success message. */
export default function ActionForm({
  action,
  submitLabel,
  resetOnSuccess = false,
  className = "space-y-4",
  footerClassName = "space-y-3",
  children,
}: {
  action: (prev: State, formData: FormData) => Promise<State>;
  submitLabel: string;
  resetOnSuccess?: boolean;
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
    <form ref={ref} action={formAction} className={className}>
      {children}
      <div className={footerClassName}>
        {state.error && <p className="text-sm text-red-600 dark:text-red-400">{state.error}</p>}
        {state.ok && <p className="text-sm text-primary">{state.ok}</p>}
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending && <Loader2 className="w-4 h-4 animate-spin" />}
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
