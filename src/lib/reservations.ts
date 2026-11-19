import { ApiError, apiFetch } from "./api";
import type { Reservation } from "./types";

/** Body of POST /reservations. Times are ISO strings with an offset. */
export type ReservationInput = {
  laboratory_id: string;
  start_at: string;
  end_at: string;
  participants: number;
  purpose: string | null;
};

/** A professor books directly (APPROVED); a student sends a request. */
export function createReservation(input: ReservationInput) {
  return apiFetch<Reservation>("/reservations", {
    method: "POST",
    json: input,
  }).catch(translateError);
}

/** True when the slot was taken by someone else meanwhile (HTTP 409). */
export const isOverlap = (error: unknown) =>
  error instanceof ApiError && error.status === 409;

// Backend messages are codes or English; show the known ones in Romanian.
const MESSAGES: [match: string, message: string][] = [
  [
    "RESERVATION_OVERLAP",
    "Intervalul a fost ocupat între timp. Alege alt interval.",
  ],
  ["start_at must be in the future", "Intervalul a început deja."],
  [
    "must fit the laboratory hours",
    "Intervalul trebuie să fie în programul laboratorului.",
  ],
  [
    "participants exceeds the laboratory capacity",
    "Sunt mai mulți participanți decât locuri în laborator.",
  ],
  ["Laboratory not found", "Laboratorul nu mai există sau a fost dezactivat."],
  // KAN-57 (student requests)
  [
    "a student request needs at least",
    "O cerere de student are nevoie de cel puțin 2 participanți.",
  ],
  [
    "ACTIVE_PENALTY",
    "Ai o penalizare activă după o anulare târzie, așa că nu poți trimite cereri deocamdată.",
  ],
  [
    "Only professors and students",
    "Doar profesorii și studenții pot rezerva un laborator.",
  ],
  // before KAN-57 was merged
  [
    "Only professors can book",
    "Doar profesorii pot rezerva direct un laborator.",
  ],
  [
    "Student reservation requests are not available yet",
    "Cererile de rezervare pentru studenți vor fi disponibile în curând.",
  ],
];

function translateError(error: unknown): never {
  if (error instanceof ApiError) {
    const known = MESSAGES.find(([match]) => error.message.includes(match));
    if (known) throw new ApiError(error.status, known[1]);
  }
  throw error;
}
