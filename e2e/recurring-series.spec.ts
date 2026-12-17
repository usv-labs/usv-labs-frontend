import { expect, type Page, test } from "@playwright/test";

import { book } from "./helpers/api";
import {
  addMinutes,
  dragSelect,
  findFreeRun,
  type FreeRun,
  openLabCalendar,
} from "./helpers/calendar";
import { findRow } from "./helpers/lists";
import { STORAGE_STATE } from "./helpers/sessions";

/**
 * KAN-102 – A professor books a lab every week from the booking panel
 * (prototype 04: «Repetă săptămânal»), sees the series in «Rezervările mele»
 * and cancels the whole series (prototype 12 / 12b).
 */
const LAB = "C110"; // no other test books it
const OVERLAP_LAB = "D301"; // the overlap test leaves a booking there

/** "2027-01-12" + 14 → "2027-01-26" */
function plusDays(date: string, days: number) {
  const day = new Date(`${date}T12:00:00Z`);
  day.setUTCDate(day.getUTCDate() + days);
  return day.toISOString().slice(0, 10);
}

/** Turns the selection into a weekly series until `until`. */
async function repeatWeekly(page: Page, until: string) {
  await page.getByRole("switch", { name: "Repetă săptămânal" }).click();
  await page.getByLabel("Până la").fill(until);
}

const everyWeek = (run: FreeRun) => `în fiecare ${run.day.toLowerCase()}`;

test.describe("Rezervare săptămânală (profesor)", () => {
  test.use({ storageState: STORAGE_STATE.professor });

  test("rezervă 4 săptămâni, vede seria în «Rezervările mele» și o anulează", async ({
    page,
  }) => {
    const activity = `Test automat KAN-102 #${Date.now()}`;
    await openLabCalendar(page, LAB);
    const run = await findFreeRun(page, 2);
    const time = `${run.times[0]} – ${addMinutes(run.times[1], 30)}`;

    await test.step(`selectează ${run.day} ${time}`, () =>
      dragSelect(page, run));

    await test.step("«Repetă săptămânal» până peste 3 săptămâni", async () => {
      await repeatWeekly(page, plusDays(run.date, 21));
      await expect(
        page.getByText(`${everyWeek(run)}, ${time}`, { exact: false }),
      ).toBeVisible();
      await expect(page.getByText("4 rezervări vor fi create.")).toBeVisible();
    });

    await test.step("rezervă săptămânal", async () => {
      await page
        .getByRole("textbox", { name: "Activitate (opțional)" })
        .fill(activity);
      await page.getByRole("button", { name: "Rezervă săptămânal" }).click();
      await expect(
        page.getByText("Serie creată", { exact: true }),
      ).toBeVisible();
    });

    const series = page
      .getByRole("listitem")
      .filter({ hasText: `${LAB} – ` })
      .filter({ hasText: `${everyWeek(run)}, ${time}` });

    await test.step("«Rezervările mele» arată rezervarea ca parte din serie", async () => {
      await page.getByRole("link", { name: "Rezervările mele" }).click();
      // every week of the series is a row with the same activity
      const row = (await findRow(page, activity)).first();
      await expect(row).toContainText(`Serie · ${everyWeek(run)}`);
      await expect(
        page.getByRole("heading", { name: /Serii recurente/ }),
      ).toBeVisible();
      await expect(series).toContainText("4 rezervări");
    });

    await test.step("anulează toată seria", async () => {
      await series.getByRole("button", { name: "Anulează seria" }).click();
      const dialog = page.getByRole("alertdialog");
      await expect(dialog).toContainText("Anulezi toată seria?");
      await dialog.getByRole("button", { name: "Anulează seria" }).click();
      await expect(
        page.getByText("Seria a fost anulată", { exact: true }),
      ).toBeVisible();
      await expect(series).toHaveCount(0);
    });
  });

  test("o săptămână ocupată: nu se creează nimic și sunt arătate datele ocupate", async ({
    page,
    request,
  }) => {
    await openLabCalendar(page, OVERLAP_LAB);
    const run = await findFreeRun(page, 2);
    const taken = plusDays(run.date, 7);

    await test.step(`alt profesor rezervă ${taken} la aceeași oră`, async () => {
      // already booked by an earlier run of this test: the week is taken either way
      await book(request, "otherProfessor", {
        lab: OVERLAP_LAB,
        date: taken,
        from: run.times[0],
        to: addMinutes(run.times[1], 30),
        participants: 5,
      });
    });

    await test.step("seria de 3 săptămâni este refuzată", async () => {
      await dragSelect(page, run);
      await repeatWeekly(page, plusDays(run.date, 14));
      await expect(page.getByText("3 rezervări vor fi create.")).toBeVisible();
      await page.getByRole("button", { name: "Rezervă săptămânal" }).click();
      const alert = page.getByRole("alert").filter({
        hasText: "Unele săptămâni sunt deja ocupate",
      });
      await expect(alert).toBeVisible();
      await expect(alert).toContainText("Nu s-a creat nicio rezervare");
      // the selection stays, to pick another end date
      await expect(
        page.getByRole("button", { name: "Rezervă săptămânal" }),
      ).toBeVisible();
    });
  });
});
