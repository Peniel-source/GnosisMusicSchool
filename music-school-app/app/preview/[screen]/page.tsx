import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PortalShell from "@/components/portal/PortalShell";
import { adminTabs, studentTabs } from "@/lib/portal/tabs";
import { previewOn } from "@/lib/portal/preview-gate";
import { sampleControl, sampleStudio } from "@/lib/portal/sample";
import ControlPreview from "./ControlPreview";
import StudioPreview from "./StudioPreview";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Preview with sample data", robots: { index: false } };

/** /preview/student, /preview/student-first-visit and /preview/admin: the portal without signing in, on made-up data. */
export default async function Preview({ params }: { params: Promise<{ screen: string }> }) {
  if (!previewOn) notFound();
  const { screen } = await params;
  if (screen === "student" || screen === "student-first-visit") {
    return (
      <PortalShell area="Studio" title="Ama's studio" note="Preview with sample data" tabs={studentTabs} home="/portal">
        <StudioPreview data={sampleStudio()} firstVisit={screen === "student-first-visit"} />
      </PortalShell>
    );
  }
  if (screen === "admin") {
    return (
      <PortalShell title="Control room" note="Preview with sample data" tabs={adminTabs} home="/admin">
        <ControlPreview data={sampleControl()} />
      </PortalShell>
    );
  }
  notFound();
}
