import type { Metadata } from "next";
import { redirect } from "next/navigation";
import PortalBar from "@/components/portal/PortalBar";
import PortalOff from "@/components/portal/PortalOff";
import { portalEnabled } from "@/lib/portal/config";
import { getCurrentProfile, homeFor } from "@/lib/portal/auth";
import StringsBand from "@/components/story/StringsBand";
import LoginForm from "./LoginForm";

export const metadata: Metadata = { title: "Sign in · Gnosis Fundamental Music Academy" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  if (!portalEnabled) return <PortalOff />;
  const { next, error } = await searchParams;
  const { profile } = await getCurrentProfile();
  if (profile?.active) redirect(homeFor(profile.role));

  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/portal";
  return (
    <>
    <PortalBar area="Portal" home="/portal/login" over />
    <section data-stage className="stage relative isolate flex min-h-svh items-center overflow-hidden">
      <StringsBand shape="string" at={-0.62} className="-z-10" />
      <div className="mx-auto grid w-full max-w-7xl items-center gap-10 px-4 pt-28 pb-16 sm:px-6 lg:grid-cols-[1.2fr_1fr] lg:px-8">
        <h1 className="text-[clamp(2.8rem,7.5vw,6.8rem)] leading-[0.95] font-semibold tracking-[-0.035em] text-balance">Your studio is waiting</h1>
        <LoginForm next={safeNext} linkError={error === "link"} paused={Boolean(profile && !profile.active)} />
      </div>
    </section>
    </>
  );
}
