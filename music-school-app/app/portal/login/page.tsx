import type { Metadata } from "next";
import { redirect } from "next/navigation";
import PortalOff from "@/components/portal/PortalOff";
import { portalEnabled } from "@/lib/portal/config";
import { getCurrentProfile } from "@/lib/portal/auth";
import LoginForm from "./LoginForm";

export const metadata: Metadata = { title: "Student login · Gnosis Fundamental Music Academy" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  if (!portalEnabled) return <PortalOff />;
  const { next, error } = await searchParams;
  const { profile } = await getCurrentProfile();
  if (profile?.active) redirect(profile.role === "admin" ? "/admin" : "/portal");

  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/portal";
  return (
    <div className="pt-32 pb-24 min-h-[80vh] flex items-center justify-center px-4">
      <LoginForm next={safeNext} linkError={error === "link"} />
    </div>
  );
}
