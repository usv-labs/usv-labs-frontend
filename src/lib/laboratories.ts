import { ApiError, apiFetch } from "./api";
import type { Equipment, Laboratory, LaboratoryDetail, Page } from "./types";

/** Body of POST /laboratories; PATCH takes any subset of it. */
export type LaboratoryInput = {
  code: string;
  name: string;
  building: string;
  room: string;
  capacity: number;
  description: string | null;
  /** "HH:MM" */
  open_time: string;
  /** "HH:MM" */
  close_time: string;
};

export const laboratoriesKey = ["laboratories"] as const;

export function fetchLaboratories({
  search = "",
  minCapacity = null,
  equipmentIds = [],
  page = 1,
  pageSize = 12,
}: {
  search?: string;
  /** at least this many seats; null = any */
  minCapacity?: number | null;
  /** the lab must have all of them */
  equipmentIds?: string[];
  page?: number;
  pageSize?: number;
}) {
  const params = new URLSearchParams({
    page: String(page),
    page_size: String(pageSize),
  });
  if (search) params.set("search", search);
  if (minCapacity) params.set("min_capacity", String(minCapacity));
  // repeated, as the API expects: ?equipment_id=a&equipment_id=b
  for (const id of equipmentIds) params.append("equipment_id", id);
  return apiFetch<Page<Laboratory>>(`/laboratories?${params}`);
}

export const equipmentKey = ["equipment"] as const;

/** The equipment catalog, sorted by name (options of the labs filter). */
export function fetchEquipment() {
  return apiFetch<Equipment[]>("/equipment");
}

export function fetchLaboratory(id: string) {
  return apiFetch<LaboratoryDetail>(`/laboratories/${id}`).catch(
    translateError,
  );
}

export function createLaboratory(input: LaboratoryInput) {
  return apiFetch<Laboratory>("/laboratories", {
    method: "POST",
    json: input,
  }).catch(translateError);
}

export function updateLaboratory(
  id: string,
  changes: Partial<LaboratoryInput>,
) {
  return apiFetch<Laboratory>(`/laboratories/${id}`, {
    method: "PATCH",
    json: changes,
  }).catch(translateError);
}

export function deactivateLaboratory(id: string) {
  return apiFetch<void>(`/laboratories/${id}`, { method: "DELETE" }).catch(
    translateError,
  );
}

// Backend messages are in English; show the known ones in Romanian.
const MESSAGES: Record<string, string> = {
  "Laboratory code already exists": "Există deja un laborator cu acest cod.",
  "Laboratory not found": "Laboratorul nu mai există sau a fost dezactivat.",
  "Admin role required": "Doar administratorii pot modifica laboratoarele.",
  "close_time must be after open_time":
    "Ora de închidere trebuie să fie după ora de deschidere.",
};

function translateError(error: unknown): never {
  if (error instanceof ApiError) {
    const known = Object.entries(MESSAGES).find(([english]) =>
      error.message.includes(english),
    );
    if (known) throw new ApiError(error.status, known[1]);
  }
  throw error;
}
