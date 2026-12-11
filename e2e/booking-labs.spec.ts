import { expect, test } from "@playwright/test";

import { myReservationsAt } from "./helpers/api";
import {
  addMinutes,
  dragSelect,
  findFreeRun,
  openLabCalendar,
} from "./helpers/calendar";
import { STORAGE_STATE } from "./helpers/sessions";

/**
 * KAN-107 – Direct booking, data-driven: the same booking in several labs
 * with different capacities (seed). Each lab is its own test and the tests
 * run in parallel; every lab is used only here, so they never compete for
 * the same slot.
 */
test.describe.configure({ mode: "parallel" });

const LABS = [
  { code: "A118", capacity: 40 },
  { code: "B112", capacity: 24 },
  { code: "D104", capacity: 16 },
  { code: "E012", capacity: 12 },
];

test.describe("Rezervare directă în mai multe laboratoare", () => {
  test.use({ storageState: STORAGE_STATE.professor });

  for (const lab of LABS) {
    test(`${lab.code}: rezervă pentru capacitatea maximă (${lab.capacity} locuri)`, async ({
      page,
      request,
    }) => {
      await openLabCalendar(page, lab.code);
      const run = await findFreeRun(page, 2);
      const interval = `${run.times[0]} – ${addMinutes(run.times[1], 30)}`;
      const participants = page.getByRole("spinbutton", {
        name: "Participanți",
      });
      const submit = page.getByRole("button", { name: "Rezervă", exact: true });

      await test.step(`selectează ${interval} prin tragere`, async () => {
        await dragSelect(page, run);
        const panel = page
          .getByText("Rezervare directă", { exact: true })
          .locator("..");
        await expect(panel).toContainText(interval);
        await expect(panel).toContainText("1 h");
      });

      await test.step(`participanții pornesc de la ${lab.capacity}`, async () => {
        await expect(participants).toHaveValue(String(lab.capacity));
        await expect(
          page.getByText(
            `Între 1 și ${lab.capacity} (locurile laboratorului).`,
          ),
        ).toBeVisible();
      });

      await test.step(`${lab.capacity + 1} persoane nu sunt acceptate`, async () => {
        await participants.fill(String(lab.capacity + 1));
        await expect(participants).toHaveAttribute("aria-invalid", "true");
        await expect(submit).toBeDisabled();
      });

      await test.step(`rezervă pentru ${lab.capacity} persoane`, async () => {
        await participants.fill(String(lab.capacity));
        await submit.click();
        await expect(
          page.getByText("Rezervare confirmată", { exact: true }),
        ).toBeVisible();
      });

      await test.step("rezervarea există, aprobată, cu toate locurile", async () => {
        const [booking, ...others] = await myReservationsAt(
          request,
          "professor",
          { lab: lab.code, date: run.date, time: run.times[0] },
        );
        expect(others).toHaveLength(0);
        expect(booking.participants).toBe(lab.capacity);
        expect(booking.status).toMatch(/approved/i);
      });
    });
  }
});
