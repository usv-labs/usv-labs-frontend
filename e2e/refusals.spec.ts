import { expect, test } from "@playwright/test";

import { type Account } from "./helpers/accounts";
import { apiCall, bucharestTime, labId, myReservationsAt } from "./helpers/api";
import { dragSelect, findFreeRun, openLabCalendar } from "./helpers/calendar";
import { STORAGE_STATE } from "./helpers/sessions";

/**
 * KAN-107 – Bookings the backend must refuse (negative tests,
 * data-driven): each row sends one wrong reservation straight to the API
 * and checks the status and the reason. Plus the same refusal seen by a
 * user: a student with a penalty tries to send a request.
 *
 * Lab A310 (18 seats, 08:00–20:00) is used only here.
 */
test.describe.configure({ mode: "parallel" });

const LAB = "A310";
const CAPACITY = 18;
const MISSING_LAB = "00000000-0000-4000-8000-000000000000";

/** YYYY-MM-DD, `offset` days from today. */
function day(offset: number) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${m}-${d}`;
}

type Booking = {
  date: string;
  from: string;
  to: string;
  participants: number;
  lab?: string;
};

const REFUSED: {
  case: string;
  as: Account;
  booking: Booking;
  status: number;
  reason: RegExp;
}[] = [
  {
    case: "administratorul nu poate rezerva",
    as: "admin",
    booking: { date: day(20), from: "10:00", to: "11:00", participants: 5 },
    status: 403,
    reason: /Only professors and students/,
  },
  {
    case: "mai mulți participanți decât locuri",
    as: "professor",
    booking: {
      date: day(20),
      from: "11:00",
      to: "12:00",
      participants: CAPACITY + 1,
    },
    status: 422,
    reason: /capacity/,
  },
  {
    case: "interval în trecut",
    as: "professor",
    booking: { date: day(-1), from: "10:00", to: "11:00", participants: 5 },
    status: 422,
    reason: /future/,
  },
  {
    case: "în afara programului laboratorului",
    as: "professor",
    booking: { date: day(20), from: "20:30", to: "21:30", participants: 5 },
    status: 422,
    reason: /laboratory hours/,
  },
  {
    case: "sfârșitul înaintea începutului",
    as: "professor",
    booking: { date: day(20), from: "13:00", to: "12:00", participants: 5 },
    status: 422,
    reason: /./,
  },
  {
    case: "laborator inexistent",
    as: "professor",
    booking: {
      date: day(20),
      from: "14:00",
      to: "15:00",
      participants: 5,
      lab: MISSING_LAB,
    },
    status: 404,
    reason: /Laboratory not found/,
  },
  {
    case: "cerere de student pentru o singură persoană",
    as: "student",
    booking: { date: day(20), from: "15:00", to: "16:00", participants: 1 },
    status: 422,
    reason: /at least/,
  },
  {
    case: "student cu penalizare activă",
    as: "penalizedStudent",
    booking: { date: day(20), from: "16:00", to: "17:00", participants: 2 },
    status: 403,
    reason: /ACTIVE_PENALTY/,
  },
];

test.describe("Rezervări refuzate de API", () => {
  for (const row of REFUSED) {
    test(`${row.status}: ${row.case}`, async ({ request }) => {
      const { booking } = row;
      const answer = await apiCall(request, row.as, "POST", "/reservations", {
        laboratory_id: booking.lab ?? (await labId(request, LAB)),
        start_at: bucharestTime(booking.date, booking.from),
        end_at: bucharestTime(booking.date, booking.to),
        participants: booking.participants,
      });
      expect(answer.status, answer.detail).toBe(row.status);
      expect(answer.detail).toMatch(row.reason);
    });
  }

  test("401: fără token", async ({ request }) => {
    const answer = await apiCall(
      request,
      null,
      "GET",
      "/reservations?scope=mine",
    );
    expect(answer.status).toBe(401);
  });

  test("401: token inventat", async ({ request }) => {
    const answer = await apiCall(
      request,
      { token: "nu-este-un-token" },
      "GET",
      "/reservations?scope=mine",
    );
    expect(answer.status).toBe(401);
  });

  test("403: studentul nu poate aproba o cerere", async ({ request }) => {
    const answer = await apiCall(
      request,
      "student",
      "POST",
      `/reservations/${MISSING_LAB}/approve`,
    );
    expect(answer.status).toBe(403);
    expect(answer.detail).toMatch(/Only professors can review/);
  });
});

test.describe("Student cu penalizare (interfață)", () => {
  test.use({ storageState: STORAGE_STATE.penalizedStudent });

  test("cererea este refuzată cu mesajul despre penalizare", async ({
    page,
    request,
  }) => {
    await openLabCalendar(page, LAB);
    const run = await findFreeRun(page, 2);

    await test.step("selectează un interval și trimite cererea", async () => {
      await dragSelect(page, run);
      await page.getByRole("button", { name: "Trimite cererea" }).click();
    });

    await test.step("apare motivul refuzului", async () => {
      await expect(
        page.getByText(
          "Ai o penalizare activă după o anulare târzie, așa că nu poți trimite cereri deocamdată.",
        ),
      ).toBeVisible();
    });

    await test.step("nu s-a creat nicio cerere", async () => {
      const mine = await myReservationsAt(request, "penalizedStudent", {
        lab: LAB,
        date: run.date,
        time: run.times[0],
      });
      expect(mine).toHaveLength(0);
    });
  });
});
