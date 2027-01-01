import { chooseEmails } from "@/lib/email/choice";
import { getCurrentProfile } from "@/lib/portal/auth";
import ActionForm from "./ActionForm";
import Toggle from "./Toggle";
import { Card } from "./ui";

/** Lets students and instructors turn off everything but essential emails. */
export default async function EmailChoice() {
  const { supabase, profile } = await getCurrentProfile();
  if (!profile) return null;
  const { data, error } = await supabase.from("email_preferences").select("updates").eq("profile_id", profile.id).maybeSingle();
  if (error) return null; // email.sql hasn't been run yet
  const what = profile.role === "student" ? "New lessons, reminders and messages." : "New students, lessons the school books, and today's list each morning.";
  return (
    <div id="emails" className="scroll-mt-28">
      <Card title="Emails">
        <ActionForm action={chooseEmails} submitLabel="Save" quiet className="max-w-2xl space-y-4">
          <Toggle name="updates" label="Email me updates" hint={`${what} We always email you when a lesson is moved or cancelled.`} on={data?.updates !== false} />
        </ActionForm>
      </Card>
    </div>
  );
}
