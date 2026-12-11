import { expect, test } from "@playwright/test";

import { apiCall } from "./helpers/api";
import { loginAs } from "./helpers/auth";
import { STORAGE_STATE, type SavedSession } from "./helpers/sessions";

/**
 * KAN-107 – What must be refused (negative tests, data-driven): pages
 * opened without logging in, pages of another role, and a session after
 * logging out. Each row is its own test; the rows run in parallel.
 */
test.describe.configure({ mode: "parallel" });

const PROTECTED_PAGES = ["/labs", "/bookings", "/requests", "/admin/labs"];

const WRONG_ROLE: {
  who: SavedSession;
  label: string;
  path: string;
  message: string;
}[] = [
  {
    who: "student",
    label: "studentul",
    path: "/requests",
    message: "Doar pentru profesori",
  },
  {
    who: "student",
    label: "studentul",
    path: "/admin/labs",
    message: "Doar pentru administratori",
  },
  {
    who: "professor",
    label: "profesorul",
    path: "/admin/labs",
    message: "Doar pentru administratori",
  },
  {
    who: "admin",
    label: "administratorul",
    path: "/requests",
    message: "Doar pentru profesori",
  },
];

test.describe("Fără autentificare", () => {
  for (const path of PROTECTED_PAGES) {
    test(`${path} trimite la autentificare`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login$/);
      await expect(
        page.getByRole("heading", { name: "Intră în cont" }),
      ).toBeVisible();
    });
  }
});

test.describe("Pagini ale altui rol", () => {
  for (const row of WRONG_ROLE) {
    test.describe(row.label, () => {
      test.use({ storageState: STORAGE_STATE[row.who] });

      test(`${row.label} nu are acces la ${row.path}`, async ({ page }) => {
        await page.goto(row.path);
        await expect(
          page.getByText(row.message, { exact: true }),
        ).toBeVisible();
        // the protected data is not shown
        await expect(page.getByRole("table")).toHaveCount(0);
      });
    });
  }
});

test("după ieșirea din cont, paginile și sesiunea veche nu mai merg", async ({
  page,
  request,
}) => {
  // a fresh login of its own: logging out must not end the saved sessions
  await loginAs(page, "otherProfessor");
  const token = await page.evaluate(
    () =>
      (
        JSON.parse(localStorage.getItem("usv-labs-auth") ?? "{}") as {
          state?: { session?: { accessToken?: string } };
        }
      ).state?.session?.accessToken ?? "",
  );
  expect(token).not.toBe("");

  await test.step("iese din cont din meniu", async () => {
    await page.getByRole("button", { name: /Elena Munteanu/ }).click();
    await page.getByRole("menuitem", { name: "Ieși din cont" }).click();
    await expect(page).toHaveURL(/\/login$/);
  });

  await test.step("«Rezervările mele» trimite din nou la autentificare", async () => {
    await page.goto("/bookings");
    await expect(page).toHaveURL(/\/login$/);
  });

  await test.step("tokenul vechi este refuzat de API (401)", async () => {
    const answer = await apiCall(
      request,
      { token },
      "GET",
      "/reservations?scope=mine",
    );
    expect(answer.status).toBe(401);
  });
});
