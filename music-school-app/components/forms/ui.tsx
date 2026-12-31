import { AlertCircle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

/** Form pieces shared by registration, booking, contact, RSVP and sign-in. */

export const inputClass =
  "w-full rounded-xl border border-border bg-background px-4 py-3.5 text-base text-foreground placeholder:text-muted-foreground/70 transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30";
export const labelClass = "mb-2 block text-sm font-medium text-foreground";
export const pressClass =
  "inline-flex items-center justify-center gap-2 rounded-full bg-brass px-8 py-3.5 font-semibold text-brass-foreground transition-[background-color,transform] hover:bg-brass-light active:scale-95 disabled:pointer-events-none disabled:opacity-60";

/** A choice that presses down like a key. */
export function Key({ on, className, ...props }: { on: boolean } & React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      aria-pressed={on}
      {...props}
      className={cn(
        "rounded-xl border px-4 py-3.5 text-left font-medium transition-[transform,background-color,border-color,color] duration-150 active:translate-y-0.5",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-40",
        on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-foreground hover:border-primary",
        className
      )}
    />
  );
}

export function FormError({ children }: { children: React.ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {children}
    </p>
  );
}

/** Honeypot for spam bots. Real visitors never see or fill this. */
export function BotField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <p className="hidden" aria-hidden="true">
      <label>
        Don&apos;t fill this out:{" "}
        <input name="bot-field" tabIndex={-1} autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} />
      </label>
    </p>
  );
}

export function Sending({ busy, children }: { busy: boolean; children: React.ReactNode }) {
  return busy ? <><Loader2 className="h-4 w-4 animate-spin" /> Sending</> : children;
}

/** A concert ticket that fills in as the form does. */
export function Ticket({ title, rows, price, className }: { title: string; rows: [string, string][]; price?: string; className?: string }) {
  return (
    <div className={cn("ticket relative w-full max-w-md bg-[#f6fbfb] text-[#0a2a2e]", className)}>
      <div className="px-7 pt-6 pb-5">
        <p className="text-sm text-[#0b7875]">Gnosis Music School</p>
        <p className="mt-1 text-3xl leading-none font-semibold tracking-tight">{title}</p>
      </div>
      <dl className="border-t border-dashed border-[#0a2a2e]/30 px-7 py-5 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-5 py-1.5">
            <dt className="shrink-0 text-[#0a2a2e]/65">{label}</dt>
            <dd className={cn("text-right font-medium transition-opacity duration-500", value ? "opacity-100" : "opacity-30")}>{value || "to choose"}</dd>
          </div>
        ))}
        {price && (
          <div className="mt-3 flex items-baseline justify-between border-t border-[#0a2a2e]/15 pt-4">
            <dt className="text-[#0a2a2e]/65">Intro lesson</dt>
            <dd className="text-2xl font-semibold">{price}</dd>
          </div>
        )}
      </dl>
    </div>
  );
}
