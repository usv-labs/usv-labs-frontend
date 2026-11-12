import type { Metadata } from "next";

import { LaboratoriesBrowser } from "@/components/laboratories-browser";

export const metadata: Metadata = { title: "Laboratoare" };

export default function LaboratoriesPage() {
  return <LaboratoriesBrowser />;
}
