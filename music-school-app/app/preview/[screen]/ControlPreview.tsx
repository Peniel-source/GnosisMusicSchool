"use client";

import { useState } from "react";
import ControlRoom from "@/components/control/ControlRoom";
import type { ControlData } from "@/lib/portal/control";
import type { LessonStatus } from "@/lib/portal/types";

export default function ControlPreview({ data }: { data: ControlData }) {
  const [marks, setMarks] = useState<Record<string, LessonStatus>>({});
  const lessons = data.lessons.map((l) => ({ ...l, status: marks[l.id] ?? l.status }));
  return <ControlRoom data={{ ...data, lessons }} mark={async (id, status) => setMarks((m) => ({ ...m, [id]: status }))} handle={async () => {}} />;
}
