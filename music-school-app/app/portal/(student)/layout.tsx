import PortalOff from "@/components/portal/PortalOff";
import PortalShell from "@/components/portal/PortalShell";
import { portalEnabled } from "@/lib/portal/config";
import { studentTabs } from "@/lib/portal/tabs";
import { requireStudent } from "@/lib/portal/auth";

export const dynamic = "force-dynamic";

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  if (!portalEnabled) return <PortalOff />;
  const { profile } = await requireStudent();
  const firstName = profile.full_name.split(" ")[0];
  return (
    <PortalShell title={firstName ? `${firstName}'s studio` : "Your studio"} area="Studio" tabs={studentTabs} home="/portal">
      {children}
    </PortalShell>
  );
}
