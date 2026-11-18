import type { Metadata } from "next";
import { Suspense } from "react";

import { LaboratoryCalendar } from "@/components/calendar/laboratory-calendar";

export const metadata: Metadata = { title: "Calendar laborator" };

export default function LaboratoryCalendarPage() {
  // The lab id is only known at request time; with Cache Components the
  // component reading it (useParams) must sit inside a Suspense boundary.
  return (
    <Suspense fallback={<div className="flex-1" aria-busy="true" />}>
      <LaboratoryCalendar />
    </Suspense>
  );
}
