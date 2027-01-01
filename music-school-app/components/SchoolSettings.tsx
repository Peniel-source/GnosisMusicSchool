"use client";

import { createContext, useContext } from "react";
import Link from "next/link";
import { DEFAULT_SETTINGS, phoneLink, type Settings } from "@/lib/settings";
import StringsBand from "@/components/story/StringsBand";

const Context = createContext<Settings>(DEFAULT_SETTINGS);

/** Gives every page the fees, hours and contact details set in Control room > Settings. */
export function SettingsProvider({ value, children }: { value: Settings; children: React.ReactNode }) {
  return <Context value={value}>{children}</Context>;
}

export const useSettings = () => useContext(Context);

/** A fee as set by the school, e.g. GH₵50. */
export function Fee({ of }: { of: "intro" | "once" | "twice" }) {
  return <>GH₵{useSettings().fees[of]}</>;
}

/** Links to call the school. With `label`, one link to its first number. */
export function CallLink({ label, className }: { label?: React.ReactNode; className?: string }) {
  const [phone] = useSettings().contact.phones;
  return phone ? <a href={`tel:${phoneLink(phone)}`} className={className}>{label ?? `Call ${phone}`}</a> : null;
}

export function SchoolAddress() {
  return <>{useSettings().contact.address}</>;
}

/** "email … or call … or …", for the legal pages. */
export function SchoolContact() {
  const { email, phones } = useSettings().contact;
  return (
    <>
      email <a href={`mailto:${email}`}>{email}</a>
      {phones.map((p, i) => <span key={p}>{i ? " or " : " or call "}<a href={`tel:${phoneLink(p)}`}>{p}</a></span>)}
    </>
  );
}

/** For forms that couldn't be sent: "call … or email …". */
export function useSchoolReach() {
  const { email, phones } = useSettings().contact;
  return phones[0] ? `call ${phones[0]} or email ${email}` : `email ${email}`;
}

/** Shown in place of a form the school has switched off. */
export function ClosedStage({ title, text }: { title: string; text: string }) {
  return (
    <section data-stage className="stage relative isolate flex min-h-svh items-center overflow-hidden">
      <StringsBand shape="string" at={-0.62} className="-z-10" />
      <div className="mx-auto w-full max-w-7xl px-4 pt-28 pb-16 sm:px-6 lg:px-8">
        <h1 className="max-w-[14ch] text-[clamp(2.8rem,7.5vw,6.8rem)] leading-[0.95] font-semibold tracking-[-0.035em] text-balance">{title}</h1>
        <p className="mt-6 max-w-[48ch] text-lg leading-relaxed text-foreground/85">{text}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/contact" className="rounded-full bg-brass px-7 py-4 font-semibold text-brass-foreground transition-colors hover:bg-brass-light">Leave us a message</Link>
          <CallLink className="rounded-full border border-foreground/30 px-7 py-4 font-semibold transition-colors hover:border-foreground" />
        </div>
      </div>
    </section>
  );
}
