import { type APIRequestContext, expect } from "@playwright/test";

import { type Account, ACCOUNTS, PASSWORD } from "./accounts";

/**
 * Direct API calls, used to prepare data a test needs (another user's
 * booking, for example) or to check what the UI did, without clicking.
 */
const API = process.env.E2E_API_URL ?? "http://127.0.0.1:8000/api/v1";

export type Reservation = {
  id: string;
  start_at: string;
  status: string;
  participants: number;
  purpose: string | null;
};

/**
 * Tokens and lab ids are cached for the whole run: the backend allows only
 * 20 logins per minute per IP, and the tests would hit that limit.
 */
const tokens = new Map<Account, string>();
const labIds = new Map<string, string>();

/** Access token of a seeded account (logs in once per run). */
export async function apiToken(request: APIRequestContext, account: Account) {
  const cached = tokens.get(account);
  if (cached) return cached;
  const response = await request.post(`${API}/auth/login`, {
    data: { identifier: ACCOUNTS[account], password: PASSWORD },
  });
  expect(response.ok(), "API login failed: is the backend running?").toBe(true);
  const token = ((await response.json()) as { access_token: string })
    .access_token;
  tokens.set(account, token);
  return token;
}

/** Id of an active lab, found by its code. */
export async function labId(request: APIRequestContext, code: string) {
  const cached = labIds.get(code);
  if (cached) return cached;
  const token = await apiToken(request, "admin");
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

/** `account`'s upcoming reservations. */
export async function myUpcoming(
  request: APIRequestContext,
  account: Account,
): Promise<Reservation[]> {
  const token = await apiToken(request, account);
  const response = await request.get(`${API}/reservations`, {
    params: { scope: "mine", period: "upcoming", page_size: 100 },
    headers: { Authorization: `Bearer ${token}` },
  });
  return ((await response.json()) as { items: Reservation[] }).items;
}
