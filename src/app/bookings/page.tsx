import type { Metadata } from "next";

import { MyBookings } from "@/components/bookings/my-bookings";

export const metadata: Metadata = { title: "Rezervările mele" };

export default function MyBookingsPage() {
  return <MyBookings />;
}
