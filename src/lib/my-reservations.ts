import { ApiError, apiFetch } from "./api";
import type { Page, ReservationStatus } from "./types";

/** GET /reservations?scope=mine item (schemas.py → ReservationReviewItem). */
export type MyReservation = {
  id: string;
  laboratory_id: string;
  user_id: string;
  series_id: string | null;
  start_at: string;
  end_at: string;
  participants: number;
  purpose: string | null;
  status: ReservationStatus;
  reviewed_by: string | null;
  reviewed_at: string | null;
  /** Set when a professor rejected the request; "" or null = no reason given. */
  rejection_reason: string | null;
  /** Set when the reservation was cancelled (KAN-95). */
  cancelled_at?: string | null;
  created_at: string;
  laboratory: { id: string; code: string; name: string };
};

/** `upcoming`: pending, approved or rejected and not over yet; `past`: the rest. */
export type ReservationPeriod = "upcoming" | "past";

export const myReservationsKey = ["my-reservations"] as const;

export function fetchMyReservations({
  period,
  page = 1,
  pageSize = 20,
}: {
  period: ReservationPeriod;
  page?: number;
  pageSize?: number;
}) {
  const params = new URLSearchParams({
    scope: "mine",
    period,
    page: String(page),
    page_size: String(pageSize),
  });
  return apiFetch<Page<MyReservation>>(`/reservations?${params}`);
}

/** POST /reservations/{id}/cancel response (schemas.py → CancelResponse). */
export type CancelResult = {
  reservation: Omit<MyReservation, "laboratory">;
  /** Created by a confirmed late cancellation; null otherwise. */
  penalty: { valid_from: string; valid_until: string } | null;
};

/** The server's answer when an approved booking starts in less than 24 h. */
export const LATE_CANCELLATION = "LATE_CANCELLATION";

/** Whether the reservation can still be cancelled from the list. */
export const isCancellable = (reservation: MyReservation, now = Date.now()) =>
  (reservation.status === "PENDING" || reservation.status === "APPROVED") &&
  new Date(reservation.start_at).getTime() > now;

/**
 * Cancels your own reservation or request. A late cancellation of an approved
 * booking is refused with `LATE_CANCELLATION` (its message explains the
 * penalty) unless `acceptPenalty` is set.
 */
export function cancelReservation(id: string, acceptPenalty = false) {
  return apiFetch<CancelResult>(`/reservations/${id}/cancel`, {
    method: "POST",
    json: acceptPenalty ? { accept_penalty: true } : undefined,
  }).catch(translateCancelError);
}

// Backend codes in Romanian; LATE_CANCELLATION keeps the server's message.
const CANCEL_MESSAGES: Record<string, string> = {
  RESERVATION_ALREADY_STARTED:
    "Rezervarea a început deja, așa că nu mai poate fi anulată.",
  RESERVATION_NOT_CANCELLABLE:
    "Rezervarea nu mai este activă: a fost deja anulată, respinsă sau a expirat.",
  "Only the owner can cancel this reservation":
    "Poți anula doar rezervările tale.",
  "Reservation not found": "Rezervarea nu mai există.",
};

function translateCancelError(error: unknown): never {
  if (error instanceof ApiError && error.code !== LATE_CANCELLATION) {
    const known = CANCEL_MESSAGES[error.code ?? error.message];
    if (known) throw new ApiError(error.status, known, error.code);
  }
  throw error;
}
