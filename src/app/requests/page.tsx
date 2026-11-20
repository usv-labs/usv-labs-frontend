import type { Metadata } from "next";

import { PendingRequests } from "@/components/requests/pending-requests";

export const metadata: Metadata = { title: "Cereri în așteptare" };

export default function PendingRequestsPage() {
  return <PendingRequests />;
}
