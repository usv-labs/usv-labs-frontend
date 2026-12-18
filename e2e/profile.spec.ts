import { expect, type Page, test } from "@playwright/test";

import { apiCall } from "./helpers/api";
import { loginAs } from "./helpers/auth";
import { STORAGE_STATE } from "./helpers/sessions";

/**
 * KAN-100 – «Profil» (prototype 11 / 11m), opened from the user menu: the
 * display name (shown at once in the top bar) and the notification
 * preferences, saved as soon as a switch moves.
 */
const NAME = "Paul Grigore";

/** «Profil» from the top bar's user menu, opened like a user would. */
async function openProfile(page: Page) {
  await page.getByRole("banner").getByRole("button").click();
  await page.getByRole("menuitem", { name: "Profil" }).click();
  await expect(page).toHaveURL(/\/profile$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Profil" }),
  ).toBeVisible();
}

/** Access token of the session the page logged in with. */
function sessionToken(page: Page) {
  return page.evaluate(() => {
    const stored = JSON.parse(localStorage.getItem("usv-labs-auth") ?? "{}");
    return stored.state.session.accessToken as string;
  });
}

test("studentul își schimbă numele afișat și oprește notificările de respingere", async ({
  page,
  request,
}) => {
  // its own account (one login: the backend allows 20 a minute), back to
  // the seed state first, so a rerun starts the same way
  await loginAs(page, "profileStudent");
  const token = { token: await sessionToken(page) };
  await apiCall(request, token, "PATCH", "/users/me", { display_name: NAME });
  await apiCall(request, token, "PUT", "/users/me/notification-preferences", {
    preferences: [],
  });

  await openProfile(page);
  // the page reloads the account: the top bar shows the name from the server
  await expect(
    page.getByRole("banner").getByRole("button", { name: NAME }),
  ).toBeVisible();

  await test.step("schimbă numele afișat", async () => {
    const newName = `Paul G. ${Date.now() % 100000}`;
    await page.getByLabel("Nume afișat").fill(newName);
    await page.getByRole("button", { name: "Salvează" }).click();
    await expect(page.getByText("Nume salvat")).toBeVisible();
    // the top bar shows it at once, without a reload
    await expect(
      page.getByRole("banner").getByRole("button", { name: newName }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Salvează" })).toBeDisabled();

    await page.reload();
    await expect(page.getByLabel("Nume afișat")).toHaveValue(newName);
  });

  await test.step("un nume gol nu se salvează", async () => {
    await page.getByLabel("Nume afișat").fill("   ");
    await page.getByRole("button", { name: "Salvează" }).click();
    await expect(
      page.getByText("Scrie numele care să apară în aplicație."),
    ).toBeVisible();
  });

  await test.step("oprește notificările de respingere", async () => {
    const rejected = page.getByRole("switch", { name: "Cerere respinsă" });
    await expect(rejected).toBeChecked();
    await rejected.click();
    await expect(rejected).not.toBeChecked();
    await expect(page.getByText("Notificări oprite")).toBeVisible();

    // saved on the server: still off after a reload, the others still on
    await page.reload();
    await expect(
      page.getByRole("switch", { name: "Cerere respinsă" }),
    ).not.toBeChecked();
    await expect(
      page.getByRole("switch", { name: "Cerere aprobată" }),
    ).toBeChecked();
  });
});

test.describe("profesor", () => {
  test.use({ storageState: STORAGE_STATE.professor });

  test("nu vede notificările despre cereri, pe care nu le primește", async ({
    page,
  }) => {
    await page.goto("/labs");
    await openProfile(page);
    await expect(
      page.getByRole("switch", { name: "Rezervare anulată" }),
    ).toBeVisible();
    await expect(
      page.getByRole("switch", { name: "Cerere respinsă" }),
    ).toHaveCount(0);
  });
});
