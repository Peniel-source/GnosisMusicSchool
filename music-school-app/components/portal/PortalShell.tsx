import Link from "next/link";
import { LogOut } from "lucide-react";
import PortalTabs from "./PortalTabs";
import AdminBar from "./AdminBar";

export interface PortalTab {
  label: string;
  href: string;
}

/** Page frame for the student and admin portals: title row, tabs, sign out. */
export default function PortalShell({
  title,
  subtitle,
  tabs,
  home,
  note,
  admin = false,
  children,
}: {
  title: string;
  subtitle?: string;
  /** Small line under the heading, e.g. who is signed in. */
  note?: string;
  /** Admin pages hide the public site header and use a slim admin bar instead. */
  admin?: boolean;
  tabs: PortalTab[];
  home: string;
  children: React.ReactNode;
}) {
  return (
    <>
    {admin && <AdminBar />}
    <div className={`${admin ? "pt-8 lg:pt-10" : "pt-24 lg:pt-28"} pb-20 min-h-screen bg-background`}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <Link href={home} className="text-xs font-bold uppercase tracking-widest text-primary">
              {title}
            </Link>
            {subtitle && <p className="font-heading font-bold text-2xl sm:text-3xl text-foreground mt-1">{subtitle}</p>}
            {note && <p className="text-sm text-muted-foreground mt-1">{note}</p>}
          </div>
          <form action="/auth/signout" method="post">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm text-muted-foreground hover:text-foreground hover:border-primary/40 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Sign out
            </button>
          </form>
        </div>
        <PortalTabs tabs={tabs} />
        <div className="mt-8">{children}</div>
      </div>
    </div>
    </>
  );
}
