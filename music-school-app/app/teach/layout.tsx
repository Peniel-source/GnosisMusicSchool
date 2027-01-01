import type { Metadata } from "next";
import PortalOff from "@/components/portal/PortalOff";
import PortalShell from "@/components/portal/PortalShell";
import { Card } from "@/components/portal/ui";
import { requireInstructor } from "@/lib/portal/auth";
import { portalEnabled } from "@/lib/portal/config";
import { teachTabs } from "@/lib/portal/tabs";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Teaching · Gnosis Fundamental Music Academy", robots: { index: false } };

export default async function TeachLayout({ children }: { children: React.ReactNode }) {
  if (!portalEnabled) return <PortalOff />;
  const { profile, slug } = await requireInstructor();
  return (
    <PortalShell both={profile.role === "admin"} title="Teaching" note={`Signed in as ${profile.full_name || profile.email}`} tabs={teachTabs} home="/teach">
      {slug ? children : (
        <Card title="Nearly there">
          <p className="max-w-xl text-muted-foreground">Your login works, but the school hasn&apos;t linked it to your instructor profile yet. Ask them to do it in the control room, under Access. Your students appear here as soon as they have.</p>
        </Card>
      )}
    </PortalShell>
  );
}
