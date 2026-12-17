import { ApiError, apiFetch } from "./api";
import { addDays, isoDate } from "./availability";

/** The server refuses longer series (one semester). */
export const MAX_SERIES_WEEKS = 26;
/** "Până la" starts this many weeks after the selected day. */
const DEFAULT_SERIES_WEEKS = 12;

/** app/api/v1/recurring_series/schemas.py → RecurringSeriesResponse */
export type RecurringSeries = {
  id: string;
  laboratory_id: string;
  professor_id: string;
  /** ISO weekday: 1 = Monday … 7 = Sunday */
  day_of_week: number;
  /** "10:00:00", local time */
  start_time: string;
  end_time: string;
  /** "YYYY-MM-DD" */
  start_date: string;
  end_date: string;
  /** Occurrences still booked; cancelled ones don't count. */
  reservations_count: number;
  created_at: string;
};

/** Body of POST /recurring-series (a professor's weekly booking). */
export type RecurringSeriesInput = {
  laboratory_id: string;
  day_of_week: number;
  /** "HH:MM", local time */
  start_time: string;
  end_time: string;
  /** "YYYY-MM-DD" */
  start_date: string;
  end_date: string;
  participants: number;
  purpose: string | null;
};

export const seriesKey = ["recurring-series"] as const;

/** Some weeks are already booked: nothing was created. */
export class SeriesOverlapError extends ApiError {
  constructor(
    /** "YYYY-MM-DD" of every booked week */
    readonly dates: string[],
  ) {
    super(409, "Unele săptămâni sunt deja ocupate.");
  }
}

export function createSeries(input: RecurringSeriesInput) {
  return apiFetch<RecurringSeries>("/recurring-series", {
    method: "POST",
    json: input,
  }).catch(translateError);
}

/** The current professor's series, the latest first. */
export function fetchMySeries() {
  return apiFetch<RecurringSeries[]>("/recurring-series").catch(translateError);
}

/** Cancels the future occurrences; past ones stay in the history. */
export function cancelSeries(id: string) {
  return apiFetch<void>(`/recurring-series/${id}`, {
    method: "DELETE",
  }).catch(translateError);
}

/** ISO weekday of a date in the browser's time zone (1 = Monday). */
export const isoWeekday = (date: Date) => date.getDay() || 7;

/** The series' last possible day, and the one "Până la" starts with. */
export const latestUntil = (start: Date) =>
  isoDate(addDays(start, MAX_SERIES_WEEKS * 7));
export const defaultUntil = (start: Date) =>
  isoDate(addDays(start, DEFAULT_SERIES_WEEKS * 7));

/** How many weekly bookings from `start` up to `until` ("YYYY-MM-DD"). */
export function weeklyOccurrences(start: Date, until: string) {
  let count = 0;
  for (let day = start; isoDate(day) <= until; day = addDays(day, 7)) {
    count += 1;
  }
  return count;
}

const SERIES_OVERLAP = "SERIES_OVERLAP:";

// Backend messages are codes or English; show the known ones in Romanian.
const MESSAGES: [match: string, message: string][] = [
  [
    "RESERVATION_OVERLAP",
    "O săptămână a fost ocupată între timp. Încearcă din nou.",
  ],
  [
    "the first occurrence must be in the future",
    "Prima rezervare din serie a început deja.",
  ],
  [
    "must fit the laboratory hours",
    "Intervalul trebuie să fie în programul laboratorului.",
  ],
  [
    "participants exceeds the laboratory capacity",
    "Sunt mai mulți participanți decât locuri în laborator.",
  ],
  [
    "a series can last at most 26 weeks",
    `O serie poate dura cel mult ${MAX_SERIES_WEEKS} de săptămâni.`,
  ],
  ["no day between", "Nicio zi din interval nu cade în ziua aleasă."],
  ["Laboratory not found", "Laboratorul nu mai există sau a fost dezactivat."],
  ["Series not found", "Seria nu mai există."],
  [
    "Only the professor who created the series",
    "Doar profesorul care a creat seria o poate anula.",
  ],
  ["Only professors", "Doar profesorii pot rezerva un laborator săptămânal."],
];

function translateError(error: unknown): never {
  if (error instanceof ApiError) {
    // "SERIES_OVERLAP: 2027-01-12, 2027-01-19": keep the dates for the form
    if (error.message.startsWith(SERIES_OVERLAP)) {
      const dates = error.message
        .slice(SERIES_OVERLAP.length)
        .split(",")
        .map((date) => date.trim())
        .filter(Boolean);
      throw new SeriesOverlapError(dates);
    }
    const known = MESSAGES.find(([match]) => error.message.includes(match));
    if (known) throw new ApiError(error.status, known[1]);
  }
  throw error;
}
