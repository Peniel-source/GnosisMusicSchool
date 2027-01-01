import ActionForm from "@/components/portal/ActionForm";
import { Card, Field, inputClass } from "@/components/portal/ui";
import { requireAdmin } from "@/lib/portal/auth";
import { readSettings, type Day } from "@/lib/settings";
import { saveSettings } from "./actions";

const time = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

const SWITCHES = [
  ["registrationOpen", "New students can enrol on the website", "Off: the enrolment page says classes are full and offers your contact details."],
  ["bookingOpen", "Visitors can book trial lessons", "Off: the booking page says trial lessons are paused."],
  ["studentsCanTick", "Students can tick their own milestones", "Off: only instructors and super admins tick them."],
  ["instructorsCanBook", "Instructors can book lessons", "Off: only super admins add or remove lessons. Instructors still mark attendance."],
] as const;

export default async function SettingsPage() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.from("site_settings").select("data, updated_at").eq("id", 1).maybeSingle();
  if (error || !data) {
    return <Card title="One more setup step"><p className="max-w-2xl text-muted-foreground">In Supabase, open <strong>SQL Editor &gt; New query</strong>, paste everything from <code>supabase/staff.sql</code> and click <strong>Run</strong>. Then refresh this page.</p></Card>;
  }
  const s = readSettings(data.data);
  const day = (name: string, label: string, value: Day, usual: { open: number; close: number }) => (
    <div className="group grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 py-3 sm:grid-cols-[11rem_1fr]">
      <label className="flex items-center gap-2.5 font-medium"><input type="checkbox" name={`${name}_open`} defaultChecked={Boolean(value)} className="h-4 w-4 accent-[var(--primary)]" />{label}</label>
      <span className="text-muted-foreground group-has-[input[type=checkbox]:checked]:hidden">Closed</span>
      <span className="col-span-2 hidden items-center gap-3 group-has-[input[type=checkbox]:checked]:flex sm:col-span-1">
        <input type="time" name={`${name}_from`} aria-label={`${label}, opens`} defaultValue={time((value ?? usual).open)} className={inputClass} /> to
        <input type="time" name={`${name}_to`} aria-label={`${label}, closes`} defaultValue={time((value ?? usual).close)} className={inputClass} />
      </span>
    </div>
  );

  return (
    <ActionForm action={saveSettings} submitLabel="Save all settings" className="grid items-start gap-6 lg:grid-cols-2" footerClassName="sticky bottom-4 z-10 flex flex-wrap items-center justify-end gap-4 rounded-2xl border border-border bg-background p-4 lg:col-span-2">
      <Card title="What is switched on" className="lg:col-span-2">
        <ul className="grid gap-x-10 md:grid-cols-2">
          {SWITCHES.map(([name, label, hint]) => (
            <li key={name} className="border-t border-border py-4">
              <label className="flex cursor-pointer items-start justify-between gap-5">
                <span><span className="block font-semibold">{label}</span><span className="mt-0.5 block text-sm text-muted-foreground">{hint}</span></span>
                <input type="checkbox" role="switch" name={name} defaultChecked={s.switches[name]} className="peer sr-only" />
                <span aria-hidden className="relative mt-0.5 h-7 w-12 shrink-0 rounded-full bg-foreground/25 transition-colors after:absolute after:top-1 after:left-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-primary peer-checked:after:translate-x-5 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary" />
              </label>
            </li>
          ))}
        </ul>
      </Card>
      <Card title="Fees" className="space-y-4">
        <p className="-mt-2 text-sm text-muted-foreground">In Ghana cedis. They change everywhere on the website at once.</p>
        <Field label="Intro lesson"><input type="number" step="0.01" min="1" name="intro" required defaultValue={s.fees.intro} className={inputClass} /></Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Once a week, per month"><input type="number" step="0.01" min="1" name="once" required defaultValue={s.fees.once} className={inputClass} /></Field>
          <Field label="In dollars" hint="Empty hides it"><input name="onceUsd" maxLength={20} defaultValue={s.fees.onceUsd} className={inputClass} /></Field>
          <Field label="Twice a week, per month"><input type="number" step="0.01" min="1" name="twice" required defaultValue={s.fees.twice} className={inputClass} /></Field>
          <Field label="In dollars" hint="Empty hides it"><input name="twiceUsd" maxLength={20} defaultValue={s.fees.twiceUsd} className={inputClass} /></Field>
        </div>
      </Card>
      <Card title="Opening hours">
        <p className="-mt-2 mb-2 text-sm text-muted-foreground">The booking form only offers times when you&apos;re open.</p>
        <div className="divide-y divide-border">
          {day("weekdays", "Monday to Friday", s.hours.weekdays, { open: 540, close: 1200 })}
          {day("saturday", "Saturday", s.hours.saturday, { open: 600, close: 1080 })}
          {day("sunday", "Sunday", s.hours.sunday, { open: 600, close: 1080 })}
        </div>
      </Card>
      <Card title="Contact details" className="space-y-4">
        <Field label="Email"><input type="email" name="email" required defaultValue={s.contact.email} className={inputClass} /></Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Phone"><input name="phone1" maxLength={30} defaultValue={s.contact.phones[0]} className={inputClass} /></Field>
          <Field label="Second phone"><input name="phone2" maxLength={30} defaultValue={s.contact.phones[1]} className={inputClass} /></Field>
        </div>
        <Field label="Address" hint="Also used for the map on the contact page"><textarea name="address" rows={2} required maxLength={300} defaultValue={s.contact.address} className={inputClass} /></Field>
      </Card>
      <Card title="Social pages" className="space-y-3">
        <p className="-mt-2 text-sm text-muted-foreground">Paste the full address. Empty ones stay hidden.</p>
        {([["facebook", "Facebook"], ["instagram", "Instagram"], ["youtube", "YouTube"], ["tiktok", "TikTok"], ["whatsapp", "WhatsApp"]] as const).map(([key, label]) => (
          <label key={key} className="grid items-center gap-1 sm:grid-cols-[6.5rem_1fr]"><span className="text-sm font-medium">{label}</span><input name={key} maxLength={300} defaultValue={s.contact.social[key]} placeholder="https://" className={inputClass} /></label>
        ))}
      </Card>
    </ActionForm>
  );
}
