import type { Metadata } from "next";
import { Suspense } from "react";

import { LaboratoryDetails } from "@/components/laboratory-details";

export const metadata: Metadata = { title: "Detalii laborator" };

export default function LaboratoryDetailsPage() {
  // The lab id is only known at request time; with Cache Components the
  // component reading it (useParams) must sit inside a Suspense boundary.
  return (
    <Suspense fallback={<div className="flex-1" aria-busy="true" />}>
      <LaboratoryDetails />
    </Suspense>
  );
}
