"use client";

import { useTransition } from "react";
import { Check, RotateCcw } from "lucide-react";
import DeleteButton from "@/components/portal/DeleteButton";
import { deleteSubmission, setSubmissionStatus } from "./actions";

export default function SubmissionActions({ id, status }: { id: string; status: "new" | "handled" }) {
  const [pending, startTransition] = useTransition();
  const next = status === "new" ? "handled" : "new";
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        disabled={pending}
        onClick={() => startTransition(() => setSubmissionStatus(id, next))}
        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors disabled:opacity-50 ${
          status === "new"
            ? "border-primary/40 text-primary hover:bg-primary/10"
            : "border-border text-muted-foreground hover:text-foreground"
        }`}
      >
        {status === "new" ? <Check className="w-3.5 h-3.5" /> : <RotateCcw className="w-3.5 h-3.5" />}
        {status === "new" ? "Mark as handled" : "Mark as new"}
      </button>
      <DeleteButton action={() => deleteSubmission(id)} label="Delete this submission" />
    </div>
  );
}
