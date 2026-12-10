import { expect, type Page } from "@playwright/test";

import { type Account, ACCOUNTS, PASSWORD } from "./accounts";

/** Logs in through the login page and waits for the labs list. */
export async function loginAs(page: Page, account: Account) {
  await page.goto("/login");
  await page.getByLabel("Utilizator sau e-mail").fill(ACCOUNTS[account]);
  await page.getByLabel("Parolă", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Intră în cont" }).click();
  await expect(page).toHaveURL(/\/labs$/);
}
