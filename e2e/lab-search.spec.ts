import { expect, type Page, test } from "@playwright/test";

import { STORAGE_STATE } from "./helpers/sessions";

/**
 * KAN-87 – Searching for a lab (prototype 02 → 02b → 03): the search
 * tolerates typos and missing diacritics, the details show the lab's
 * equipment, and the calendar opens from there. Read-only: nothing is booked.
 */
const LAB = {
  code: "C201",
  name: "Laboratorul de Robotică",
  building: "Corp C · sala 201",
  capacity: "20 de locuri",
  hours: "08:00 – 22:00",
  // seed (backend scripts/seed.py), in the order the details list them
  equipment: [
    { name: "Braț robotic", quantity: "1×" },
    { name: "Robot mobil", quantity: "3×" },
    { name: "Stație grafică", quantity: "2×" },
  ],
};

/** Types in the search box of the labs list. */
async function search(page: Page, text: string) {
  await page.getByRole("searchbox", { name: "Caută laboratoare" }).fill(text);
}

/** The labs shown in the list, by their card's details button. */
function labCards(page: Page) {
  return page.getByRole("button", { name: /^Detaliile laboratorului / });
}

function labCard(page: Page, code: string) {
  return page.getByRole("button", {
    name: `Detaliile laboratorului ${code}`,
  });
}

/** The eyebrow above the title: "Laboratoare · 2 disponibile". */
function resultCount(page: Page, count: number) {
  return page.getByText(`Laboratoare · ${count} disponibile`, { exact: true });
}

test.describe("Căutarea unui laborator (student)", () => {
  // logged in once by e2e/auth.setup.ts (the login page is tested there)
  test.use({ storageState: STORAGE_STATE.student });

  test.beforeEach(async ({ page }) => {
    await page.goto("/labs");
    await expect(labCards(page).first()).toBeVisible();
  });

  test("găsește laboratorul cu o greșeală de scriere, vede dotările și deschide calendarul", async ({
    page,
  }) => {
    await test.step("caută «robtica» și primește doar C201", async () => {
      await search(page, "robtica");
      await expect(resultCount(page, 1)).toBeVisible();
      await expect(labCards(page)).toHaveCount(1);
      await expect(labCard(page, LAB.code)).toBeVisible();
      await expect(
        page.getByRole("heading", { name: LAB.name, level: 2 }),
      ).toBeVisible();
    });

    await test.step("deschide detaliile laboratorului", async () => {
      await labCard(page, LAB.code).click();
      await expect(page).toHaveURL(/\/labs\/[^/]+$/);
      await expect(
        page.getByRole("heading", {
          name: `${LAB.code} – ${LAB.name}`,
          level: 1,
        }),
      ).toBeVisible();
    });

    await test.step("vede informațiile și dotările", async () => {
      const info = page.getByRole("definition");
      await expect(info.filter({ hasText: LAB.building })).toBeVisible();
      await expect(info.filter({ hasText: LAB.capacity })).toBeVisible();
      await expect(info.filter({ hasText: LAB.hours })).toBeVisible();

      const items = page.getByRole("listitem");
      await expect(items).toHaveCount(LAB.equipment.length);
      for (const [index, item] of LAB.equipment.entries()) {
        const row = items.filter({ hasText: item.name });
        await expect(row).toContainText(item.quantity);
        // the first three equipment have a numbered dot on the drawing
        await expect(
          page.getByRole("button", { name: `${index + 1}. ${item.name}` }),
        ).toBeVisible();
      }
    });

    await test.step("deschide calendarul laboratorului", async () => {
      await page
        .getByRole("button", { name: "Vezi calendarul și rezervă" })
        .click();
      await expect(page).toHaveURL(/\/labs\/[^/]+\/calendar$/);
      // the week grid has loaded once its slots are there
      await expect(
        page.getByRole("button", { name: /^\S+ \d\d:\d\d$/ }).first(),
      ).toBeAttached();
    });
  });

  test("găsește laboratoarele căutând fără diacritice", async ({ page }) => {
    await test.step("«robotica» găsește «Robotică»", async () => {
      await search(page, "robotica");
      await expect(resultCount(page, 1)).toBeVisible();
      await expect(labCard(page, LAB.code)).toBeVisible();
    });

    await test.step("«retele» găsește ambele laboratoare de rețele", async () => {
      await search(page, "retele");
      await expect(resultCount(page, 2)).toBeVisible();
      await expect(labCards(page)).toHaveCount(2);
      await expect(labCard(page, "B112")).toBeVisible();
      await expect(labCard(page, "C105")).toBeVisible();
    });
  });

  test("arată un mesaj când niciun laborator nu se potrivește", async ({
    page,
  }) => {
    await search(page, "xyzqwv");
    await expect(page.getByText("Niciun laborator găsit")).toBeVisible();
    await expect(
      page.getByText("Încearcă alt nume, cod de sală sau clădire."),
    ).toBeVisible();
    await expect(labCards(page)).toHaveCount(0);

    await test.step("golirea căutării aduce înapoi toate laboratoarele", async () => {
      await search(page, "");
      await expect(labCard(page, LAB.code)).toBeVisible();
      await expect(labCards(page).nth(1)).toBeVisible();
    });
  });
});
