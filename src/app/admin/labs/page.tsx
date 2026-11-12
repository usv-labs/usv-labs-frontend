import type { Metadata } from "next";

import { AdminLaboratories } from "@/components/admin-laboratories";

export const metadata: Metadata = { title: "Administrare laboratoare" };

export default function AdminLaboratoriesPage() {
  return <AdminLaboratories />;
}
