import Link from "next/link";
import { Lock } from "lucide-react";
import PortalBar from "./PortalBar";

/** Shown on portal pages until the Supabase keys are set in Netlify. */
export default function PortalOff() {
  return (
    <>
    <PortalBar area="Portal" home="/portal" />
    <div className="pt-32 pb-24 min-h-[70vh] flex items-center justify-center px-4">
      <div className="max-w-md text-center">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
          <Lock className="h-6 w-6 text-primary" />
        </div>
        <h1 className="font-heading font-bold text-3xl text-foreground">Student portal coming soon</h1>
        <p className="mt-3 text-muted-foreground">
          We&apos;re getting the student portal ready. In the meantime, contact us for anything about your lessons.
        </p>
        <Link href="/contact" className="mt-6 inline-flex rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground">
          Contact us
        </Link>
      </div>
    </div>
    </>
  );
}
