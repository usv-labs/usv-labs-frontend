import { ApiError, apiFetch } from "./api";
import type { Page } from "./types";

/** GET /reservations?scope=toReview item (schemas.py → ReservationReviewItem). */
export type ReviewRequest = {
  id: string;
  laboratory_id: string;
  user_id: string;
  start_at: string;
  end_at: string;
  participants: number;
  purpose: string | null;
  status: string;
  created_at: string;
  user: { id: string; display_name: string | null; email: string };
  laboratory: { id: string; code: string; name: string };
};

/** Prefix of every query of the review list, including the navbar count. */
export const reviewRequestsKey = ["review-requests"] as const;

/** Upcoming PENDING requests, oldest start first (professors only). */
export function fetchPendingRequests({
  page = 1,
  pageSize = 20,
}: {
  page?: number;
  pageSize?: number;
}) {
  const params = new URLSearchParams({
    scope: "toReview",
    status: "PENDING",
    page: String(page),
    page_size: String(pageSize),
  });
  return apiFetch<Page<ReviewRequest>>(`/reservations?${params}`);
}

export function approveRequest(id: string) {
  return apiFetch<unknown>(`/reservations/${id}/approve`, {
    method: "POST",
  }).catch(translateError);
}

export function rejectRequest(id: string, reason: string) {
  return apiFetch<unknown>(`/reservations/${id}/reject`, {
    method: "POST",
    json: { reason: reason.trim() || null },
  }).catch(translateError);
}

// Backend error codes; show them in Romanian.
const MESSAGES: [match: string, message: string][] = [
  [
    "RESERVATION_OVERLAP",
    "Intervalul a fost rezervat între timp, așa că cererea nu mai poate fi aprobată. Poți s-o respingi.",
  ],
  [
    "RESERVATION_NOT_PENDING",
    "Cererea a fost deja aprobată sau respinsă de alt profesor.",
  ],
  [
    "RESERVATION_ALREADY_STARTED",
    "Intervalul cererii a început deja, așa că nu mai poate fi aprobată.",
  ],
  ["Reservation not found", "Cererea nu mai există."],
  [
    "Only professors can review",
    "Doar profesorii pot aproba sau respinge cereri.",
  ],
];

function translateError(error: unknown): never {
  if (error instanceof ApiError) {
    const known = MESSAGES.find(([match]) => error.message.includes(match));
    if (known) throw new ApiError(error.status, known[1]);
  }
  throw error;
}
