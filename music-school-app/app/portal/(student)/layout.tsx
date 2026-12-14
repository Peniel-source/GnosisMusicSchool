import PortalOff from "@/components/portal/PortalOff";
import PortalShell from "@/components/portal/PortalShell";
import { portalEnabled } from "@/lib/portal/config";
import { requireStudent } from "@/lib/portal/auth";

export const dynamic = "force-dynamic";

const tabs = [
  { label: "Overview", href: "/portal" },
  { label: "My roadmap", href: "/portal/progress" },
  { label: "Practice log", href: "/portal/practice" },
  { label: "Lessons", href: "/portal/lessons" },
];

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  if (!portalEnabled) return <PortalOff />;
  const { profile } = await requireStudent();
  const firstName = profile.full_name.split(" ")[0] || "there";
  return (
    <PortalShell title="Student portal" subtitle={`Hi, ${firstName}`} tabs={tabs} home="/portal">
      {children}
    </PortalShell>
  );
}
