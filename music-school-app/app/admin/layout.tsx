import type { Metadata } from "next";
import PortalOff from "@/components/portal/PortalOff";
import PortalShell from "@/components/portal/PortalShell";
import PortalBar from "@/components/portal/PortalBar";
import { adminTabs } from "@/lib/portal/tabs";
import { portalEnabled } from "@/lib/portal/config";
import { requireAdmin } from "@/lib/portal/auth";
import { countNewSubmissions } from "@/lib/portal/forms";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin · Gnosis Fundamental Music Academy", robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!portalEnabled)
    return (
      <>
        <PortalBar area="Control room" home="/admin" />
        <PortalOff />
      </>
    );
  const { supabase, profile } = await requireAdmin();
  const newForms = await countNewSubmissions(supabase);
  return (
    <PortalShell
      both={Boolean(profile.teaches_as)}
      title="Control room"
      note={`Signed in as ${profile.full_name || profile.email}`}
      tabs={adminTabs.map((t) => (t.href === "/admin/forms" && newForms > 0 ? { ...t, label: `${t.label} (${newForms})` } : t))}
      home="/admin"
    >
      {children}
    </PortalShell>
  );
}
