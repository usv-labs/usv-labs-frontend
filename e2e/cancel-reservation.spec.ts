import {
  type APIRequestContext,
  expect,
  type Page,
  test,
} from "@playwright/test";

import { apiCall, bucharestTime, labId } from "./helpers/api";
import { addMinutes, openLabCalendar, slot } from "./helpers/calendar";
import { findRow } from "./helpers/lists";
import { sendRequest } from "./helpers/requests";
import { STORAGE_STATE } from "./helpers/sessions";

/**
 * KAN-96 – Cancelling from «Rezervările mele» (prototype 06): a booking less
 * than 24 h ahead asks to confirm the one-week penalty, one a week ahead is
 * cancelled right away, a request is withdrawn; the slot is free again in
 * the calendar without reloading the page.
 *
 * The late cancellation is done by the professor: the penalty only blocks a
 * student's requests, so it does not get in the way of the other tests.
 */
const LAB = "C105";
const DAYS = [
  "Duminică",
  "Luni",
  "Marți",
  "Miercuri",
  "Joi",
  "Vineri",
  "Sâmbătă",
];
const HOUR = 60 * 60 * 1000;

type Booked = { date: string; from: string; to: string; purpose: string };

/** "2026-12-18" and "10:30" of a moment, in Bucharest time. */
function bucharestParts(moment: Date) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/Bucharest",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(moment)
      .map((part) => [part.type, part.value]),
  );
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    time: `${parts.hour}:${parts.minute}`,
  };
}

/**
 * Books one hour as the professor, through the API, at the first free time
 * from `fromHours` to `toHours` from now (inside the lab's 08:00 – 22:00).
 */
async function bookWithin(
  request: APIRequestContext,
  fromHours: number,
  toHours: number,
  purpose: string,
): Promise<Booked> {
  const halfHour = HOUR / 2;
  let moment = Math.ceil((Date.now() + fromHours * HOUR) / halfHour) * halfHour;
  const laboratory_id = await labId(request, LAB);
  for (; moment < Date.now() + toHours * HOUR; moment += halfHour) {
    const { date, time } = bucharestParts(new Date(moment));
    const to = addMinutes(time, 60);
    if (time < "08:00" || to > "22:00") continue;
    const { status } = await apiCall(
      request,
      "professor",
      "POST",
      "/reservations",
      {
        laboratory_id,
        start_at: bucharestTime(date, time),
        end_at: bucharestTime(date, to),
        participants: 5,
        purpose,
      },
    );
    if (status === 201) return { date, from: time, to, purpose };
  }
  throw new Error(
    `No free hour in ${LAB} between +${fromHours} h and +${toHours} h`,
  );
}

/** Day name as the week grid labels its slots ("Vineri"). */
const dayName = (date: string) =>
  DAYS[new Date(`${date}T12:00:00Z`).getUTCDay()];

/** Shows the grid week holding `date` (this week or the next one). */
async function showWeekOf(page: Page, date: string) {
  const anySlot = page.getByRole("button", { name: /^\S+ \d\d:\d\d$/ }).first();
  await expect(anySlot).toBeAttached();
  const today = bucharestParts(new Date()).date;
  const sinceMonday = (new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7;
  const sunday = new Date(`${today}T12:00:00Z`);
  sunday.setUTCDate(sunday.getUTCDate() + 6 - sinceMonday);
  if (date > sunday.toISOString().slice(0, 10)) {
    await page.getByRole("button", { name: "Săptămâna următoare" }).click();
    await expect(anySlot).toBeAttached();
  }
}

/** The confirmation window (an alert dialog; a toast is a dialog too). */
const confirmation = (page: Page, title: string) =>
  page.getByRole("alertdialog", { name: title });

/**
 * The row in «Istoric»: the list there was loaded before the cancellation and
 * is refreshed in the background, so wait for it (a cancelled future booking
 * is at the top: the history is sorted newest first).
 */
async function historyRow(page: Page, text: string) {
  await page.getByRole("tab", { name: "Istoric" }).click();
  const row = page.getByRole("row").filter({ hasText: text });
  await expect(row).toBeVisible();
  return row;
}

async function openMyBookings(page: Page) {
  await page.getByRole("link", { name: "Rezervările mele" }).click();
  await expect(page).toHaveURL(/\/bookings$/);
}

test.describe("Anularea unei rezervări (profesor)", () => {
  test.use({ storageState: STORAGE_STATE.professor });

  test("cu mai puțin de 24 h înainte: avertisment, penalizare, intervalul se eliberează", async ({
    page,
    request,
  }) => {
    const booked = await bookWithin(
      request,
      1,
      23,
      `Test automat KAN-96 târziu #${Date.now()}`,
    );
    const day = dayName(booked.date);
    const penaltyUntil = new Date(
      `${bucharestParts(new Date()).date}T12:00:00Z`,
    );
    penaltyUntil.setUTCDate(penaltyUntil.getUTCDate() + 7);
    const until = penaltyUntil
      .toISOString()
      .slice(0, 10)
      .split("-")
      .reverse()
      .join(".");

    await test.step(`în calendar, ${day} ${booked.from} e ocupat`, async () => {
      await openLabCalendar(page, LAB);
      await showWeekOf(page, booked.date);
      await expect(slot(page, day, booked.from)).toHaveCount(0);
    });

    await test.step("«Anulează» din «Rezervările mele» cere confirmare", async () => {
      await openMyBookings(page);
      const row = await findRow(page, booked.purpose);
      await row.getByRole("button", { name: "Anulează" }).click();
      const dialog = confirmation(page, "Anulezi rezervarea?");
      await expect(dialog).toContainText(`${booked.from} – ${booked.to}`);
      await dialog.getByRole("button", { name: "Anulează rezervarea" }).click();
    });

    await test.step(`serverul avertizează: penalizare până pe ${until}`, async () => {
      const dialog = confirmation(page, "Anulezi rezervarea?");
      await expect(dialog).toContainText(
        "Anulare cu mai puțin de 24 de ore înainte",
      );
      await expect(dialog).toContainText(until);
    });

    await test.step("«Anulează oricum»: anulată, cu penalizarea afișată", async () => {
      const dialog = confirmation(page, "Anulezi rezervarea?");
      await dialog.getByRole("button", { name: "Anulează oricum" }).click();
      await expect(dialog).toBeHidden();
      await expect(
        page.getByText(
          `Penalizare: nu poți face rezervări noi până pe ${until}.`,
        ),
      ).toBeVisible();
      await expect(
        page.getByRole("row").filter({ hasText: booked.purpose }),
      ).toHaveCount(0);
    });

    await test.step("în «Istoric» apare «Anulată»", async () => {
      const row = await historyRow(page, booked.purpose);
      await expect(row).toContainText("Anulată");
      await expect(row.getByRole("button", { name: "Anulează" })).toHaveCount(
        0,
      );
    });

    await test.step("intervalul e liber în calendar, fără reîncărcarea paginii", async () => {
      const row = page.getByRole("row").filter({ hasText: booked.purpose });
      await row.getByRole("button", { name: "Calendar" }).click();
      await expect(page).toHaveURL(/\/calendar$/);
      await showWeekOf(page, booked.date);
      await expect(slot(page, day, booked.from)).toBeEnabled();
    });
  });

  test("cu o săptămână înainte: se anulează fără avertisment", async ({
    page,
    request,
  }) => {
    const booked = await bookWithin(
      request,
      7 * 24,
      9 * 24,
      `Test automat KAN-96 la timp #${Date.now()}`,
    );

    await page.goto("/bookings");
    const row = await findRow(page, booked.purpose);
    await row.getByRole("button", { name: "Anulează" }).click();
    const dialog = confirmation(page, "Anulezi rezervarea?");
    await dialog.getByRole("button", { name: "Anulează rezervarea" }).click();

    await expect(dialog).toBeHidden();
    await expect(
      page.getByText("Rezervare anulată", { exact: true }),
    ).toBeVisible();
    await expect(page.getByText(/^Penalizare:/)).toHaveCount(0);
    await expect(await historyRow(page, booked.purpose)).toContainText(
      "Anulată",
    );
  });
});

test.describe("Retragerea unei cereri (student)", () => {
  test.use({ storageState: STORAGE_STATE.student });

  test("o cerere în așteptare se retrage fără penalizare", async ({
    page,
    request,
  }) => {
    const purpose = `Test automat KAN-96 cerere #${Date.now()}`;
    const inAWeek = bucharestParts(new Date(Date.now() + 7 * 24 * HOUR)).date;
    let sent = false;
    for (const from of ["09:00", "11:00", "13:00", "15:00", "17:00", "19:00"]) {
      const response = await sendRequest(request, "student", {
        lab: LAB,
        date: inAWeek,
        from,
        to: addMinutes(from, 60),
        participants: 2,
        purpose,
      });
      if (response.status() === 201) {
        sent = true;
        break;
      }
    }
    expect(sent, "the student could send a request").toBe(true);

    await page.goto("/bookings");
    const row = await findRow(page, purpose);
    await expect(row).toContainText("În așteptare");
    await row.getByRole("button", { name: "Retrage cererea" }).click();
    const dialog = confirmation(page, "Retragi cererea?");
    await expect(dialog).toContainText("fără nicio penalizare");
    await dialog.getByRole("button", { name: "Retrage cererea" }).click();

    await expect(dialog).toBeHidden();
    await expect(
      page.getByText("Cerere retrasă", { exact: true }),
    ).toBeVisible();
    await expect(await historyRow(page, purpose)).toContainText("Anulată");
  });
});
