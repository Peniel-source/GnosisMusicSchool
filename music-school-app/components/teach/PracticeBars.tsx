import { cn } from "@/lib/utils";

/** Four weeks of practice, a bar a day. */
export default function PracticeBars({ days, className }: { days: number[]; className?: string }) {
  const top = Math.max(30, ...days);
  const total = days.reduce((a, b) => a + b, 0);
  return (
    <div role="img" aria-label={`${total} minutes practised in four weeks, ${days.slice(-7).reduce((a, b) => a + b, 0)} in the last seven days`} className={cn("flex h-10 items-end gap-[2px]", className)}>
      {days.map((m, i) => (
        <span key={i} style={{ height: m ? `${Math.max(14, (m / top) * 100)}%` : "3px" }} className={cn("min-w-[2px] flex-1 rounded-full", m ? "bg-primary" : "bg-foreground/15", i < 21 && m && "opacity-55")} />
      ))}
    </div>
  );
}
