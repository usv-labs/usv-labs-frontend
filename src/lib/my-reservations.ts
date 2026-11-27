import { apiFetch } from "./api";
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
