import { expect, type Page, test } from "@playwright/test";

import { STORAGE_STATE } from "./helpers/sessions";

/**
 * KAN-106 – Filters of the labs list (prototype 02): minimum capacity and
 * equipment next to the search, all kept in the URL, so a reload or a link
 * sent to a colleague shows the same results. Read-only.
 *
 * Seed (backend scripts/seed.py): in «Corp C», with at least 20 seats and a
 * «Stație grafică» there are C105, C201 and C302; only C302 also has a
 * «Server GPU».
 */
const EXPECTED = ["C105", "C201", "C302"];

function labCards(page: Page) {
  return page.getByRole("button", { name: /^Detaliile laboratorului / });
}

/** Codes of the labs shown, in order. */
async function shownCodes(page: Page) {
  const labels = await labCards(page).evaluateAll((buttons) =>
    buttons.map((b) => b.getAttribute("aria-label") ?? ""),
  );
  return labels.map((label) => label.replace("Detaliile laboratorului ", ""));
}

async function expectCodes(page: Page, codes: string[]) {
  await expect(labCards(page)).toHaveCount(codes.length);
  expect((await shownCodes(page)).sort()).toEqual(codes);
}

async function pickEquipment(page: Page, name: string) {
  const input = page.getByRole("combobox", { name: "Dotări" });
  await input.click();
  await input.fill(name);
  await page.getByRole("option", { name, exact: true }).click();
  await page.keyboard.press("Escape");
}

test.describe("Filtrele listei de laboratoare (student)", () => {
  test.use({ storageState: STORAGE_STATE.student });

  test.beforeEach(async ({ page }) => {
    await page.goto("/labs");
    await expect(labCards(page).first()).toBeVisible();
  });

  test("caută «Corp C», filtrează după 20 de locuri și o dotare, iar reîncărcarea și linkul păstrează rezultatul", async ({
    page,
    browser,
  }) => {
    await test.step("caută «Corp C» și alege minim 20 de locuri", async () => {
      await page
        .getByRole("searchbox", { name: "Caută laboratoare" })
        .fill("Corp C");
      await page.getByRole("spinbutton", { name: "Minim locuri" }).fill("20");
      await expect(page).toHaveURL(/min_capacity=20/);
    });

    await test.step("alege dotarea «Stație grafică»", async () => {
      await pickEquipment(page, "Stație grafică");
      await expect(page).toHaveURL(/equipment=/);
      await expectCodes(page, EXPECTED);
    });

    await test.step("după reîncărcare, căutarea, filtrele și rezultatul rămân", async () => {
      await page.reload();
      await expect(
        page.getByRole("searchbox", { name: "Caută laboratoare" }),
      ).toHaveValue("Corp C");
      await expect(
        page.getByRole("spinbutton", { name: "Minim locuri" }),
      ).toHaveValue("20");
      await expect(page.getByText("Stație grafică")).toBeVisible();
      await expectCodes(page, EXPECTED);
    });

    await test.step("un coleg care deschide linkul vede același rezultat", async () => {
      const context = await browser.newContext({
        storageState: STORAGE_STATE.student,
      });
      try {
        const colleague = await context.newPage();
        await colleague.goto(page.url());
        await expectCodes(colleague, EXPECTED);
      } finally {
        await context.close();
      }
    });
  });

  test("două dotări: laboratorul trebuie să le aibă pe amândouă", async ({
    page,
  }) => {
    await pickEquipment(page, "Stație grafică");
    await pickEquipment(page, "Server GPU");

    await expectCodes(page, ["C302"]);
  });

  test("«Șterge filtrele» golește căutarea, filtrele și URL-ul", async ({
    page,
  }) => {
    await page.goto("/labs?search=Corp+C&min_capacity=40");
    await expect(page.getByText("Niciun laborator găsit")).toBeVisible();

    await page.getByRole("button", { name: "Șterge filtrele" }).first().click();

    await expect(page).toHaveURL(/\/labs$/);
    await expect(
      page.getByRole("searchbox", { name: "Caută laboratoare" }),
    ).toHaveValue("");
    await expect(
      page.getByRole("spinbutton", { name: "Minim locuri" }),
    ).toHaveValue("");
    await expect(labCards(page).nth(1)).toBeVisible();
  });
});
