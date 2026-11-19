import { apiFetch } from "./api";
import type { SlotState, TimeSlot } from "./types";

/** A selected time range: consecutive free (or pending) slots. */
export type Selection = { start: Date; end: Date };

/** Consecutive slots in the same non-free state, shown as one block. */
export type SlotRun = {
  state: Exclude<SlotState, "FREE">;
  start: Date;
  end: Date;
  reservationId: string | null;
};

export const availabilityKey = (labId: string, weekStart: string) =>
  ["availability", labId, weekStart] as const;

/** Slots of one lab from `from` to `to` (both "YYYY-MM-DD", inclusive). */
export function fetchAvailability(labId: string, from: string, to: string) {
  const params = new URLSearchParams({ from, to });
  return apiFetch<TimeSlot[]>(`/laboratories/${labId}/availability?${params}`);
}

/** "YYYY-MM-DD" of a date in the browser's time zone. */
export function isoDate(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function addDays(date: Date, days: number) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

/** Monday 00:00 of the week containing `date`. */
export function startOfWeek(date: Date) {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  result.setDate(result.getDate() - ((result.getDay() + 6) % 7));
  return result;
}

/** Merges back-to-back OCCUPIED slots of the same reservation, and PENDING ones. */
export function mergeRuns(slots: TimeSlot[]): SlotRun[] {
  const runs: SlotRun[] = [];
  for (const slot of slots) {
    if (slot.state === "FREE") continue;
    const start = new Date(slot.start_at);
    const end = new Date(slot.end_at);
    const last = runs.at(-1);
    if (
      last &&
      last.state === slot.state &&
      last.reservationId === slot.reservation_id &&
      last.end.getTime() === start.getTime()
    ) {
      last.end = end;
    } else {
      runs.push({
        state: slot.state,
        start,
        end,
        reservationId: slot.reservation_id,
      });
    }
  }
  return runs;
}

/** True when the slot lies inside the selected range. */
export const isInside = (slot: TimeSlot, selection: Selection | null) =>
  selection !== null &&
  new Date(slot.start_at) >= selection.start &&
  new Date(slot.end_at) <= selection.end;

/**
 * Clicking the slot right before or after the selection extends it; any other
 * slot starts a new selection, and clicking the only selected slot clears it.
 */
export function nextSelection(
  current: Selection | null,
  slot: TimeSlot,
): Selection | null {
  const start = new Date(slot.start_at);
  const end = new Date(slot.end_at);
  if (!current) return { start, end };
  const same = (a: Date, b: Date) => a.getTime() === b.getTime();
  if (same(current.start, start) && same(current.end, end)) return null;
  if (same(end, current.start)) return { start, end: current.end };
  if (same(start, current.end)) return { start: current.start, end };
  return { start, end };
}

/** A slot can be picked if it hasn't started yet and nobody holds it. */
export function isSelectable(slot: TimeSlot, now = new Date()) {
  return slot.state !== "OCCUPIED" && new Date(slot.start_at) >= now;
}

/**
 * True when [start, end) is covered by known slots (so it is inside opening
 * hours) and every one of them can be picked.
 */
export function canSelect(
  slots: TimeSlot[],
  start: Date,
  end: Date,
  now = new Date(),
) {
  const covered = slots.filter(
    (slot) => new Date(slot.start_at) >= start && new Date(slot.end_at) <= end,
  );
  const slotMinutes = 30;
  const expected = (end.getTime() - start.getTime()) / (slotMinutes * 60_000);
  return (
    covered.length === expected &&
    covered.every((slot) => isSelectable(slot, now))
  );
}
