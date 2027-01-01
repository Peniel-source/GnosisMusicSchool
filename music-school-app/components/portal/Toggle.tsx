/** An on/off switch with its label and what it does. */
export default function Toggle({ name, label, hint, on }: { name: string; label: string; hint: string; on: boolean }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-5">
      <span><span className="block font-semibold">{label}</span><span className="mt-0.5 block text-sm text-muted-foreground">{hint}</span></span>
      <input type="checkbox" role="switch" name={name} defaultChecked={on} className="peer sr-only" />
      <span aria-hidden className="relative mt-0.5 h-7 w-12 shrink-0 rounded-full bg-foreground/25 transition-colors after:absolute after:top-1 after:left-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-primary peer-checked:after:translate-x-5 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary" />
    </label>
  );
}
