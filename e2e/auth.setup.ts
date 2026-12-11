import { test as setup } from "@playwright/test";

import { loginAs } from "./helpers/auth";
import { STORAGE_STATE } from "./helpers/sessions";

/**
 * Logs in once per run through the real login page and saves each session
 * (localStorage) for the tests. The backend allows only 20 logins per
 * minute per IP, so the tests must not log in one by one.
 */
for (const account of ["professor", "student"] as const) {
  setup(`autentificare ${account}`, async ({ page }) => {
    await loginAs(page, account);
    await page.context().storageState({ path: STORAGE_STATE[account] });
  });
}
