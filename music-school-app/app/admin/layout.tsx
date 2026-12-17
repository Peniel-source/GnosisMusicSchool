import type { Metadata } from "next";
import PortalOff from "@/components/portal/PortalOff";
import PortalShell from "@/components/portal/PortalShell";
import AdminBar from "@/components/portal/AdminBar";
import { portalEnabled } from "@/lib/portal/config";
import { requireAdmin } from "@/lib/portal/auth";
import { countNewSubmissions } from "@/lib/portal/forms";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin · Gnosis Fundamental Music Academy", robots: { index: false } };

const tabs = [
  { label: "Overview", href: "/admin" },
  { label: "Students", href: "/admin/students" },
  { label: "Lessons & attendance", href: "/admin/lessons" },
  { label: "Instructors", href: "/admin/instructors" },
  { label: "Announcements", href: "/admin/announcements" },
  { label: "Website forms", href: "/admin/forms" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!portalEnabled)
    return (
      <>
        <AdminBar />
        <PortalOff />
      </>
    );
  const { supabase, profile } = await requireAdmin();
  const newForms = await countNewSubmissions(supabase);
  return (
    <PortalShell
      admin
      title="Gnosis Fundamental Music Academy"
      subtitle="Admin portal"
      note={`Signed in as ${profile.full_name || profile.email}`}
      tabs={tabs.map((t) => (t.href === "/admin/forms" && newForms > 0 ? { ...t, label: `${t.label} (${newForms})` } : t))}
      home="/admin"
    >
      {children}
    </PortalShell>
  );
}
