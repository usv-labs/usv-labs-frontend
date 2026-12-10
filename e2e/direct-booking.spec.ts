import { expect, test } from "@playwright/test";

import { loginAs } from "./helpers/auth";
import {
  addMinutes,
  dragSelect,
  findFreeRun,
  openLabCalendar,
} from "./helpers/calendar";

/**
 * KAN-85 – A professor books a lab directly from the calendar, selecting a
 * longer interval by dragging over the free slots.
 */
test("profesorul rezervă direct un interval selectat prin tragere", async ({
  page,
}) => {
  await test.step("se autentifică ca profesor", async () => {
    await loginAs(page, "professor");
  });

  await test.step("deschide calendarul laboratorului C201", async () => {
    await openLabCalendar(page, "C201");
  });

  // three free slots in a row: 1 h 30 min
  const run = await test.step("găsește trei intervale libere consecutive", () =>
    findFreeRun(page, 3));
  const start = run.times[0];
  const end = addMinutes(run.times[2], 30);

  await test.step(`trage de la ${start} până la ${run.times[2]}`, async () => {
    await dragSelect(page, run);
  });

  const panel = page
    .getByText("Rezervare directă", { exact: true })
    .locator("..");
  await test.step("panoul arată intervalul și durata", async () => {
    await expect(panel).toContainText(`${start} – ${end}`);
    await expect(panel).toContainText("1 h 30 min");
    await expect(
      page.getByText("Rezervarea este confirmată imediat."),
    ).toBeVisible();
  });

  await test.step("completează și trimite rezervarea", async () => {
    await page.getByRole("spinbutton", { name: "Participanți" }).fill("10");
    await page
      .getByRole("textbox", { name: "Activitate (opțional)" })
      .fill("Test automat Playwright – KAN-85");
    await page.getByRole("button", { name: "Rezervă", exact: true }).click();
  });

  await test.step("rezervarea este confirmată", async () => {
    await expect(
      page.getByRole("heading", { name: "Rezervare confirmată" }),
    ).toBeVisible();
  });

  await test.step("intervalele apar ocupate în calendar", async () => {
    // an occupied slot is no longer a button that can be selected
    for (const time of run.times) {
      await expect(
        page.getByRole("button", { name: `${run.day} ${time}`, exact: true }),
      ).toHaveCount(0);
    }
  });
});
