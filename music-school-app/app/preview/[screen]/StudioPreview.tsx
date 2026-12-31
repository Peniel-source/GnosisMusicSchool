"use client";

import Studio from "@/components/studio/Studio";
import type { StudioData } from "@/lib/portal/studio";

export default function StudioPreview({ data, firstVisit }: { data: StudioData; firstVisit: boolean }) {
  return <Studio data={data} firstVisit={firstVisit} save={async () => ({ error: "This is a preview, so nothing was saved." })} onSeen={() => {}} />;
}
