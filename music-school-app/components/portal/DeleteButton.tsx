"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";

/** Two-step delete: first tap asks, second tap deletes. */
export default function DeleteButton({ action, label = "Delete" }: { action: () => Promise<unknown>; label?: string }) {
  const [armed, setArmed] = useState(false);
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onBlur={() => setArmed(false)}
      onClick={() => {
        if (!armed) return setArmed(true);
        startTransition(async () => {
          await action();
          setArmed(false);
        });
      }}
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
        armed ? "bg-red-500/10 text-red-600 dark:text-red-400" : "text-muted-foreground hover:text-foreground"
      }`}
      aria-label={label}
      title={label}
    >
      <Trash2 className="w-3.5 h-3.5" />
      {armed ? "Tap to confirm" : null}
    </button>
  );
}
