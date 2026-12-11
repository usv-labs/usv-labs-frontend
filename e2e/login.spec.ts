import { expect, type Page, test } from "@playwright/test";

import { PASSWORD } from "./helpers/accounts";

/**
 * KAN-107 – Login, data-driven: the same steps with several accounts and
 * several wrong inputs. Each row is its own test and the rows run in
 * parallel. No saved session here: every test starts logged out.
 *
 * Every row is one real login request, and the backend allows 20 per
 * minute per IP: keep this table short.
 */
test.describe.configure({ mode: "parallel" });

type ValidLogin = {
  case: string;
  identifier: string;
  name: string;
  role: string;
  /** menu items only this role has */
  links: string[];
};

const VALID: ValidLogin[] = [
  {
    case: "administrator, după utilizator",
    identifier: "admin.laboratoare",
    name: "Administrator Laboratoare",
    role: "Administrator",
    links: ["Administrare"],
  },
  {
    case: "profesor, după e-mail",
    identifier: "andrei.ionescu@usv.ro",
    name: "Andrei Ionescu",
    role: "Profesor",
    links: ["Cereri în așteptare"],
  },
  {
    case: "student, după utilizator",
    identifier: "mihai.rusu",
    name: "Mihai Rusu",
    role: "Student",
    links: [],
  },
  {
    case: "student, după e-mail cu spații în jur",
    identifier: "  ana.moraru@student.usv.ro  ",
    name: "Ana Moraru",
    role: "Student",
    links: [],
  },
];

/** Menu items that depend on the role. */
const ROLE_LINKS = ["Administrare", "Cereri în așteptare"];

const INVALID = [
  {
    case: "parolă greșită",
    identifier: "mihai.rusu",
    password: "parola-gresita-1",
  },
  {
    case: "utilizator inexistent",
    identifier: "nu.exista.in.seed",
    password: PASSWORD,
  },
  {
    case: "parola cu literele mari și mici inversate",
    identifier: "andrei.ionescu",
    password: [...PASSWORD]
      .map((c) => (c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase()))
      .join(""),
  },
  { case: "câmpuri goale", identifier: "", password: "" },
  {
    case: "injecție SQL în ambele câmpuri",
    identifier: "' OR '1'='1' --",
    password: "' OR '1'='1",
  },
  {
    case: "e-mail corect, dar cu domeniul greșit",
    identifier: "andrei.ionescu@student.usv.ro",
    password: PASSWORD,
  },
];

async function submitLogin(page: Page, identifier: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Utilizator sau e-mail").fill(identifier);
  await page.getByLabel("Parolă", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Intră în cont" }).click();
}

test.describe("Autentificare cu date multiple", () => {
  for (const row of VALID) {
    test(`reușește: ${row.case}`, async ({ page }) => {
      await test.step(`se autentifică cu «${row.identifier.trim()}»`, () =>
        submitLogin(page, row.identifier, PASSWORD));

      await test.step("ajunge la laboratoare, cu numele și rolul în meniu", async () => {
        await expect(page).toHaveURL(/\/labs$/);
        const header = page.getByRole("banner");
        await expect(header.getByText(row.name)).toBeVisible();
        await expect(header.getByText(row.role, { exact: true })).toBeVisible();
      });

      await test.step("meniul are doar opțiunile rolului", async () => {
        const nav = page.getByRole("navigation", {
          name: "Navigare principală",
        });
        for (const link of ROLE_LINKS) {
          const item = nav.getByRole("link", { name: new RegExp(`^${link}`) });
          await expect(item).toHaveCount(row.links.includes(link) ? 1 : 0);
        }
      });
    });
  }

  for (const row of INVALID) {
    test(`este refuzată: ${row.case}`, async ({ page }) => {
      await test.step("trimite datele greșite", () =>
        submitLogin(page, row.identifier, row.password));

      await test.step("rămâne pe pagină, cu mesaj și câmpuri marcate", async () => {
        await expect(
          page.getByText("Utilizator sau parolă greșite."),
        ).toBeVisible();
        await expect(page).toHaveURL(/\/login$/);
        await expect(page.getByLabel("Utilizator sau e-mail")).toHaveAttribute(
          "aria-invalid",
          "true",
        );
        await expect(
          page.getByLabel("Parolă", { exact: true }),
        ).toHaveAttribute("aria-invalid", "true");
      });
    });
  }
});
