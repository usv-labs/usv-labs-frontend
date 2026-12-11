import { expect, type Page, test } from "@playwright/test";

import { book, bucharestTime, myUpcoming } from "./helpers/api";
import {
  addMinutes,
  drag,
  dragSelect,
  findFreeRun,
  openLabCalendar,
  showWeekOf,
  slot,
} from "./helpers/calendar";
import { findRow } from "./helpers/lists";
import { STORAGE_STATE } from "./helpers/sessions";

/**
 * KAN-85 – Direct booking by a professor (prototype 04): selecting an
 * interval by dragging, booking it, and the rules around it (occupied slots,
 * a booking made meanwhile by someone else, participants, the past).
 */
const LAB = "C201";
const CAPACITY = 20;

/** The "Rezervare directă" panel with the selected day, interval and length. */
function selectionPanel(page: Page) {
  return page.getByText("Rezervare directă", { exact: true }).locator("..");
}

test.describe("Rezervare directă (profesor)", () => {
  // logged in once by e2e/auth.setup.ts (the login page is tested there)
  test.use({ storageState: STORAGE_STATE.professor });

  test.beforeEach(async ({ page }) => {
    await openLabCalendar(page, LAB);
  });

  test("rezervă prin tragere 1 h 30 min și o vede în «Rezervările mele»", async ({
    page,
  }) => {
    const activity = `Test automat KAN-85 #${Date.now()}`;
    const run = await findFreeRun(page, 3);
    const end = addMinutes(run.times[2], 30);

    await test.step(`trage de la ${run.times[0]} până la ${run.times[2]}`, () =>
      dragSelect(page, run));

    await test.step("panoul arată intervalul și durata", async () => {
      await expect(selectionPanel(page)).toContainText(
        `${run.times[0]} – ${end}`,
      );
      await expect(selectionPanel(page)).toContainText("1 h 30 min");
      await expect(
        page.getByText("Rezervarea este confirmată imediat."),
      ).toBeVisible();
    });

    await test.step("rezervă pentru 10 persoane", async () => {
      await page.getByRole("spinbutton", { name: "Participanți" }).fill("10");
      await page
        .getByRole("textbox", { name: "Activitate (opțional)" })
        .fill(activity);
      await page.getByRole("button", { name: "Rezervă", exact: true }).click();
      await expect(
        page.getByText("Rezervare confirmată", { exact: true }),
      ).toBeVisible();
    });

    await test.step("intervalele nu mai pot fi selectate", async () => {
      for (const time of run.times) {
        await expect(slot(page, run.day, time)).toHaveCount(0);
      }
    });

    await test.step("apare «Aprobată» în «Rezervările mele»", async () => {
      await page.getByRole("link", { name: "Rezervările mele" }).click();
      const row = await findRow(page, activity);
      await expect(row).toContainText("Aprobată");
      await expect(row).toContainText(`${run.times[0]} – ${end}`);
      await expect(row).toContainText("10");
    });
  });

  test("tragerea se oprește înaintea unui interval ocupat", async ({
    page,
    request,
  }) => {
    const run = await findFreeRun(page, 4);
    const [first, , third, fourth] = run.times;

    await test.step(`alt profesor ocupă ${fourth} (pregătire prin API)`, async () => {
      const response = await book(request, "otherProfessor", {
        lab: LAB,
        date: run.date,
        from: fourth,
        to: addMinutes(fourth, 30),
        participants: 5,
      });
      expect(response.status()).toBe(201);
      await page.reload();
      await showWeekOf(page, run);
      await expect(slot(page, run.day, fourth)).toHaveCount(0);
    });

    await test.step(`trage de la ${first} peste ${fourth}`, () =>
      drag(page, run.day, first, fourth));

    await test.step("selecția se oprește la intervalul ocupat", async () => {
      await expect(selectionPanel(page)).toContainText(
        `${first} – ${addMinutes(third, 30)}`,
      );
      await expect(selectionPanel(page)).toContainText("1 h 30 min");
    });
  });

  test("alt profesor rezervă același interval între timp", async ({
    page,
    request,
  }) => {
    const run = await findFreeRun(page, 2);
    const end = addMinutes(run.times[1], 30);

    await test.step("selectează intervalul și completează formularul", async () => {
      await dragSelect(page, run);
      await expect(selectionPanel(page)).toContainText(
        `${run.times[0]} – ${end}`,
      );
      await page.getByRole("spinbutton", { name: "Participanți" }).fill("10");
    });

    await test.step("între timp, alt profesor îl rezervă (prin API)", async () => {
      const response = await book(request, "otherProfessor", {
        lab: LAB,
        date: run.date,
        from: run.times[0],
        to: end,
        participants: 10,
      });
      expect(response.status()).toBe(201);
    });

    await test.step("rezervarea este refuzată cu un mesaj clar", async () => {
      await page.getByRole("button", { name: "Rezervă", exact: true }).click();
      await expect(
        page.getByText("Intervalul a fost ocupat între timp"),
      ).toBeVisible();
      await expect(
        page.getByText("Alege mai întâi un interval din calendar."),
      ).toBeVisible();
    });

    await test.step("profesorul nu are nicio rezervare pe interval", async () => {
      const start = new Date(bucharestTime(run.date, run.times[0])).getTime();
      const mine = await myUpcoming(request, "professor");
      expect(
        mine.filter((r) => new Date(r.start_at).getTime() === start),
      ).toHaveLength(0);
    });
  });

  test("numărul de participanți trebuie să fie între 1 și capacitate", async ({
    page,
    request,
  }) => {
    const run = await findFreeRun(page, 1);
    const participants = page.getByRole("spinbutton", { name: "Participanți" });
    const submit = page.getByRole("button", { name: "Rezervă", exact: true });
    const before = (await myUpcoming(request, "professor")).length;

    await test.step("selectează un interval", async () => {
      await slot(page, run.day, run.times[0]).click();
      await expect(participants).toHaveValue(String(CAPACITY));
      await expect(
        page.getByText(`Între 1 și ${CAPACITY} (locurile laboratorului).`),
      ).toBeVisible();
    });

    for (const value of ["0", String(CAPACITY + 1), "-3"]) {
      await test.step(`${value} persoane: câmp invalid, «Rezervă» inactiv`, async () => {
        await participants.fill(value);
        await expect(participants).toHaveAttribute("aria-invalid", "true");
        await expect(submit).toBeDisabled();
      });
    }

    await test.step(`${CAPACITY} persoane: se poate rezerva`, async () => {
      await participants.fill(String(CAPACITY));
      await expect(participants).not.toHaveAttribute("aria-invalid", "true");
      await expect(submit).toBeEnabled();
    });

    await test.step("nu s-a creat nicio rezervare", async () => {
      expect(await myUpcoming(request, "professor")).toHaveLength(before);
    });
  });

  test("intervalele din trecut nu pot fi selectate", async ({ page }) => {
    const enabledSlots = page.locator(
      'button[aria-label]:not([disabled])[aria-label$=":00"], button[aria-label]:not([disabled])[aria-label$=":30"]',
    );

    await test.step("săptămâna anterioară nu are intervale libere", async () => {
      await page.getByRole("button", { name: "Săptămâna anterioară" }).click();
      await expect(
        page.getByRole("button", { name: /^\S+ \d\d:\d\d$/ }).first(),
      ).toBeAttached();
      await expect(enabledSlots).toHaveCount(0);
    });

    await test.step("în săptămâna curentă, ieri nu poate fi selectat", async () => {
      await page.getByRole("button", { name: "Azi" }).click();
      const yesterday = [
        "Duminică",
        "Luni",
        "Marți",
        "Miercuri",
        "Joi",
        "Vineri",
        "Sâmbătă",
      ][(new Date().getDay() + 6) % 7];
      // on Monday "yesterday" was in the previous week, already checked
      test.skip(yesterday === "Duminică", "ieri a fost în săptămâna trecută");
      const slots = page.getByRole("button", {
        name: new RegExp(`^${yesterday} \\d\\d:\\d\\d$`),
      });
      await expect(slots.first()).toBeAttached();
      for (const button of await slots.all()) {
        await expect(button).toBeDisabled();
      }
    });
  });
});
