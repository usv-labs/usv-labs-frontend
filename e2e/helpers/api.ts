import { readFileSync } from "node:fs";

import { type APIRequestContext, expect } from "@playwright/test";

import { type Account, ACCOUNTS, PASSWORD } from "./accounts";
import { STORAGE_STATE } from "./sessions";

/**
 * Direct API calls, used to prepare data a test needs (another user's
 * booking, for example) or to check what the UI did, without clicking.
 */
const API = process.env.E2E_API_URL ?? "http://127.0.0.1:8000/api/v1";

export type Reservation = {
  id: string;
  laboratory_id: string;
  start_at: string;
  status: string;
  participants: number;
  purpose: string | null;
};

/**
 * Tokens and lab ids are cached per worker: the backend allows only 20
 * logins per minute per IP, and parallel workers would hit that limit.
 */
const tokens = new Map<Account, string>();
const labIds = new Map<string, string>();

/** Token from a session saved by `auth.setup.ts`, if there is one. */
function savedToken(account: Account) {
  const file = STORAGE_STATE[account as keyof typeof STORAGE_STATE];
  if (!file) return null;
  try {
    const state = JSON.parse(readFileSync(file, "utf-8")) as {
      origins: { localStorage: { name: string; value: string }[] }[];
    };
    const auth = state.origins
      .flatMap((origin) => origin.localStorage)
      .find((item) => item.name === "usv-labs-auth");
    if (!auth) return null;
    return (
      (
        JSON.parse(auth.value) as {
          state: { session: { accessToken: string } | null };
        }
      ).state.session?.accessToken ?? null
    );
  } catch {
    return null;
  }
}

/**
 * Access token of a seeded account: from its saved session when the setup
 * made one (no extra login), otherwise by logging in once per worker.
 */
export async function apiToken(request: APIRequestContext, account: Account) {
  const cached = tokens.get(account) ?? savedToken(account);
  if (cached) {
    tokens.set(account, cached);
    return cached;
  }
  const response = await request.post(`${API}/auth/login`, {
    data: { identifier: ACCOUNTS[account], password: PASSWORD },
  });
  expect(response.ok(), "API login failed: is the backend running?").toBe(true);
  const token = ((await response.json()) as { access_token: string })
    .access_token;
  tokens.set(account, token);
  return token;
}

/**
 * A raw API call as `account` (or with no token / a given token), for tests
 * that check what the backend refuses. Returns the status and the detail.
 */
export async function apiCall(
  request: APIRequestContext,
  as: Account | { token: string } | null,
  method: "GET" | "POST" | "PUT" | "PATCH",
  path: string,
  data?: object,
) {
  const token =
    as === null
      ? null
      : typeof as === "string"
        ? await apiToken(request, as)
        : as.token;
  const response = await request.fetch(`${API}${path}`, {
    method,
    data,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  const body = (await response.json().catch(() => ({}))) as {
    detail?: unknown;
  };
  return {
    status: response.status(),
    detail: JSON.stringify(body.detail ?? ""),
  };
}

/** Id of an active lab, found by its code. */
export async function labId(request: APIRequestContext, code: string) {
  const cached = labIds.get(code);
  if (cached) return cached;
  // any logged-in user can list labs: use the saved professor session
  const token = await apiToken(request, "professor");
  const response = await request.get(`${API}/laboratories`, {
    params: { search: code },
    headers: { Authorization: `Bearer ${token}` },
  });
  const page = (await response.json()) as {
    items: { id: string; code: string }[];
  };
  const lab = page.items.find((item) => item.code === code);
  if (!lab) throw new Error(`Lab ${code} not found`);
  labIds.set(code, lab.id);
  return lab.id;
}

/** Bucharest UTC offset on a date, e.g. "+02:00" (summer time aware). */
function bucharestOffset(date: string) {
  const name = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Bucharest",
    timeZoneName: "longOffset",
  })
    .formatToParts(new Date(`${date}T12:00:00Z`))
    .find((part) => part.type === "timeZoneName")?.value;
  return name?.replace("GMT", "") || "+02:00";
}

/** "2026-12-12" + "10:30" → ISO time with the Bucharest offset. */
export function bucharestTime(date: string, time: string) {
  return `${date}T${time}:00${bucharestOffset(date)}`;
}

/** Books an interval as `account` (a professor's booking is approved). */
export async function book(
  request: APIRequestContext,
  account: Account,
  booking: {
    lab: string;
    date: string;
    from: string;
    to: string;
    participants: number;
  },
) {
  const token = await apiToken(request, account);
  return request.post(`${API}/reservations`, {
    headers: { Authorization: `Bearer ${token}` },
    data: {
      laboratory_id: await labId(request, booking.lab),
      start_at: bucharestTime(booking.date, booking.from),
      end_at: bucharestTime(booking.date, booking.to),
      participants: booking.participants,
    },
  });
}

/** All of `account`'s upcoming reservations (every page). */
export async function myUpcoming(
  request: APIRequestContext,
  account: Account,
): Promise<Reservation[]> {
  const token = await apiToken(request, account);
  const all: Reservation[] = [];
  for (let page = 1; ; page++) {
    const response = await request.get(`${API}/reservations`, {
      params: { scope: "mine", period: "upcoming", page, page_size: 100 },
      headers: { Authorization: `Bearer ${token}` },
    });
    const body = (await response.json()) as {
      items: Reservation[];
      pages: number;
    };
    all.push(...body.items);
    if (page >= body.pages) return all;
  }
}

/**
 * `account`'s upcoming reservations in one lab starting at `date` `time`.
 * Filtering by lab keeps the check right while other workers book too.
 */
export async function myReservationsAt(
  request: APIRequestContext,
  account: Account,
  slot: { lab: string; date: string; time: string },
) {
  const lab = await labId(request, slot.lab);
  const start = new Date(bucharestTime(slot.date, slot.time)).getTime();
  return (await myUpcoming(request, account)).filter(
    (r) => r.laboratory_id === lab && new Date(r.start_at).getTime() === start,
  );
}
