import type { Metadata } from "next";
import { Suspense } from "react";

import { MyBookings } from "@/components/bookings/my-bookings";

export const metadata: Metadata = { title: "Rezervările mele" };

export default function MyBookingsPage() {
  // the tab and page are read from the URL (nuqs → useSearchParams): Suspense
  return (
    <Suspense fallback={<div className="flex-1" aria-busy="true" />}>
      <MyBookings />
    </Suspense>
  );
}
