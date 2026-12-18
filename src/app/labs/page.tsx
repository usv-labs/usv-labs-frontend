import type { Metadata } from "next";
import { Suspense } from "react";

import { LaboratoriesBrowser } from "@/components/laboratories-browser";

export const metadata: Metadata = { title: "Laboratoare" };

export default function LaboratoriesPage() {
  // search, filters and page are read from the URL (nuqs → useSearchParams),
  // known only at request time: with Cache Components that needs Suspense
  return (
    <Suspense fallback={<div className="flex-1" aria-busy="true" />}>
      <LaboratoriesBrowser />
    </Suspense>
  );
}
