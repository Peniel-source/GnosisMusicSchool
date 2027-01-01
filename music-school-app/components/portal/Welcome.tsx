import { headers } from "next/headers";
import { emailSetup } from "@/lib/email/send";
import type { Profile } from "@/lib/portal/types";

/** After adding someone: their sign-in address, ready to send. */
export default async function Welcome({ person }: { person: Pick<Profile, "full_name" | "email" | "phone" | "role"> }) {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  const address = `${host.startsWith("localhost") ? "http" : "https"}://${host}/portal/login`;
  const first = person.full_name.split(" ")[0];
  const ready = person.role === "student" ? "Your studio is ready." : person.role === "instructor" ? "Your instructor portal is ready." : "You now have access to the control room.";
  const message = `Hi ${first}, welcome to Gnosis Music Academy! ${ready} Sign in at ${address} with ${person.email}. There's no password: we email you a sign-in link.`;
  // Ghana numbers are written 024…, WhatsApp needs 23324…
  const digits = person.phone.replace(/\D/g, "").replace(/^0(?=\d{9}$)/, "233");
  return (
    <div className="stage flex flex-wrap items-center justify-between gap-5 rounded-3xl p-6 sm:p-7">
      <div className="max-w-xl">
        <p className="text-2xl font-semibold tracking-tight">{person.full_name} is in</p>
        <p className="mt-1.5 text-foreground/80">Send them their sign-in address: <strong className="font-semibold text-foreground">{address}</strong>. They sign in with {person.email}.{emailSetup().ready && " We email it to them too, unless welcome emails are off."}</p>
      </div>
      <a href={`https://wa.me/${digits}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" className="rounded-full bg-brass px-6 py-3 font-semibold text-brass-foreground transition-colors hover:bg-brass-light">
        Send on WhatsApp
      </a>
    </div>
  );
}
