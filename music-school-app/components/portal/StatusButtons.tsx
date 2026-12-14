"use client";

import { useTransition } from "react";
import type { LessonStatus } from "@/lib/portal/types";

const options: { status: LessonStatus; label: string; on: string }[] = [
  { status: "attended", label: "Present", on: "bg-emerald-500 text-white border-emerald-500" },
  { status: "absent", label: "Absent", on: "bg-red-500 text-white border-red-500" },
  { status: "cancelled", label: "Cancelled", on: "bg-muted-foreground text-background border-muted-foreground" },
];

/** Attendance buttons for one lesson. Tapping the active one sets it back to scheduled. */
export default function StatusButtons({
  status,
  onChange,
}: {
  status: LessonStatus;
  onChange: (status: LessonStatus) => Promise<void>;
}) {
  const [pending, startTransition] = useTransition();
  return (
    <div className={`flex gap-1 ${pending ? "opacity-60" : ""}`}>
      {options.map((o) => {
        const active = status === o.status;
        return (
          <button
            key={o.status}
            type="button"
            disabled={pending}
            onClick={() => startTransition(() => onChange(active ? "scheduled" : o.status))}
            className={`rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors ${
              active ? o.on : "border-border text-muted-foreground hover:text-foreground hover:border-primary/40"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
