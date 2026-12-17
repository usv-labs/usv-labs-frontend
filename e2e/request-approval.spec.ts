import { expect, type Page, test } from "@playwright/test";

import { book } from "./helpers/api";
import {
  addMinutes,
  dragSelect,
  findFreeRun,
  type FreeRun,
  openLabCalendar,
} from "./helpers/calendar";
import { findRow } from "./helpers/lists";
import { pageWithSession, sendRequest } from "./helpers/requests";
import { STORAGE_STATE } from "./helpers/sessions";

/**
 * KAN-86 – A student's reservation request and the professor's answer
 * (prototype 03 → 07 / 08 → 05): the student sends a request from the lab
 * calendar, a professor approves or rejects it from «Cereri în așteptare»,
 * and the student sees the answer in «Rezervările mele».
 */
// its own lab: test files run in parallel, C201 is used by direct-booking
const LAB = "C203";
const STUDENT_NAME = "Mihai Rusu";

/** "10:00 – 11:00" as the lists show an interval. */
function interval(run: FreeRun) {
  return `${run.times[0]} – ${addMinutes(run.times[run.times.length - 1], 30)}`;
}

/** The "Cerere de rezervare" panel with the selected interval. */
function requestPanel(page: Page) {
  return page.getByText("Cerere de rezervare", { exact: true }).locator("..");
}

/** «Rezervările mele», opened from the menu like a user would. */
async function openMyBookings(page: Page) {
  await page.getByRole("link", { name: "Rezervările mele" }).click();
  await expect(page).toHaveURL(/\/bookings$/);
}

test.describe("Cerere de rezervare: student → profesor", () => {
  test("studentul trimite o cerere, profesorul o aprobă, studentul o vede «Aprobată»", async ({
    browser,
  }) => {
    const purpose = `Test automat KAN-86 aprobare #${Date.now()}`;
    const student = await pageWithSession(browser, STORAGE_STATE.student);
    const professor = await pageWithSession(browser, STORAGE_STATE.professor);
    await openLabCalendar(student, LAB);
    const run = await findFreeRun(student, 2);

    await test.step(`studentul trage peste ${interval(run)} și trimite cererea`, async () => {
      await dragSelect(student, run);
      await expect(requestPanel(student)).toContainText(interval(run));
      await expect(
        student.getByText(
          "Rezervarea devine activă după aprobarea unui profesor.",
        ),
      ).toBeVisible();
      // a student's request needs at least 2 people: that is the default,
      // and "−" can't go lower; "+" adds one more
      const people = student.getByRole("spinbutton", {
        name: "Număr de persoane",
      });
      await expect(people).toHaveValue("2");
      await expect(
        student.getByRole("button", { name: "Mai puține persoane" }),
      ).toBeDisabled();
      await student.getByRole("button", { name: "Mai multe persoane" }).click();
      await expect(people).toHaveValue("3");
      await student
        .getByRole("textbox", { name: "Scop (opțional)" })
        .fill(purpose);
      await student.getByRole("button", { name: "Trimite cererea" }).click();
      await expect(
        student.getByText("Cerere trimisă", { exact: true }),
      ).toBeVisible();
    });

    await test.step("cererea apare «În așteptare» în «Rezervările mele»", async () => {
      await openMyBookings(student);
      const row = await findRow(student, purpose);
      await expect(row).toContainText("În așteptare");
      await expect(row).toContainText(interval(run));
    });

    await test.step("profesorul vede cererea, cu studentul și scopul", async () => {
      await professor.goto("/requests");
      const row = await findRow(professor, purpose);
      await expect(row).toContainText(STUDENT_NAME);
      await expect(row).toContainText(LAB);
      await expect(row).toContainText(interval(run));
    });

    await test.step("profesorul o aprobă: confirmare și cererea dispare din listă", async () => {
      const row = await findRow(professor, purpose);
      await row.getByRole("button", { name: "Aprobă" }).click();
      await expect(
        professor.getByText("Cerere aprobată", { exact: true }),
      ).toBeVisible();
      await expect(
        professor.getByRole("row").filter({ hasText: purpose }),
      ).toHaveCount(0);
    });

    await test.step("studentul o vede «Aprobată» în «Rezervările mele»", async () => {
      await student.reload();
      const row = await findRow(student, purpose);
      await expect(row).toContainText("Aprobată");
      await expect(row).toContainText(interval(run));
    });

    await student.context().close();
    await professor.context().close();
  });

  test("profesorul respinge cererea cu motiv, studentul vede motivul", async ({
    browser,
    request,
  }) => {
    const runId = Date.now();
    const purpose = `Test automat KAN-86 respingere #${runId}`;
    // a rejected request shows the reason instead of the purpose: make it unique too
    const reason = `Laboratorul este rezervat pentru examen (#${runId}).`;
    const student = await pageWithSession(browser, STORAGE_STATE.student);
    const professor = await pageWithSession(browser, STORAGE_STATE.professor);
    await openLabCalendar(student, LAB);
    const run = await findFreeRun(student, 2);

    await test.step(`studentul trimite o cerere pentru ${interval(run)} (prin API)`, async () => {
      const response = await sendRequest(request, "student", {
        lab: LAB,
        date: run.date,
        from: run.times[0],
        to: addMinutes(run.times[1], 30),
        participants: 3,
        purpose,
      });
      expect(response.status()).toBe(201);
    });

    await test.step("profesorul deschide «Respinge»: fereastra arată cererea", async () => {
      await professor.goto("/requests");
      const row = await findRow(professor, purpose);
      await row.getByRole("button", { name: "Respinge" }).click();
      const dialog = professor.getByRole("dialog", {
        name: "Respinge cererea",
      });
      await expect(dialog).toContainText("Respinge cererea");
      await expect(dialog).toContainText(STUDENT_NAME);
      await expect(dialog).toContainText(purpose);
      await expect(dialog).toContainText(interval(run));
    });

    await test.step("scrie motivul și respinge", async () => {
      const dialog = professor.getByRole("dialog", {
        name: "Respinge cererea",
      });
      await dialog
        .getByRole("textbox", { name: "Motivul respingerii (opțional)" })
        .fill(reason);
      await dialog.getByRole("button", { name: "Respinge cererea" }).click();
      await expect(dialog).toBeHidden();
      await expect(
        professor.getByText("Cerere respinsă", { exact: true }),
      ).toBeVisible();
      await expect(
        professor.getByRole("row").filter({ hasText: purpose }),
      ).toHaveCount(0);
    });

    await test.step("studentul o vede «Respinsă», cu motivul profesorului", async () => {
      await student.goto("/labs");
      await openMyBookings(student);
      const row = await findRow(student, reason);
      await expect(row).toContainText("Respinsă");
      await expect(row).toContainText(`Motiv: ${reason}`);
      await expect(row).toContainText(interval(run));
    });

    await student.context().close();
    await professor.context().close();
  });

  test("intervalul e rezervat între timp: aprobarea e refuzată cu un mesaj clar", async ({
    browser,
    request,
  }) => {
    const purpose = `Test automat KAN-86 conflict #${Date.now()}`;
    const student = await pageWithSession(browser, STORAGE_STATE.student);
    const professor = await pageWithSession(browser, STORAGE_STATE.professor);
    await openLabCalendar(student, LAB);
    const run = await findFreeRun(student, 2);
    const end = addMinutes(run.times[1], 30);

    await test.step("studentul trimite o cerere (prin API)", async () => {
      const response = await sendRequest(request, "student", {
        lab: LAB,
        date: run.date,
        from: run.times[0],
        to: end,
        participants: 2,
        purpose,
      });
      expect(response.status()).toBe(201);
    });

    await test.step("profesorul deschide lista cererilor", async () => {
      await professor.goto("/requests");
      await findRow(professor, purpose);
    });

    await test.step("între timp, alt profesor rezervă direct același interval (prin API)", async () => {
      const response = await book(request, "otherProfessor", {
        lab: LAB,
        date: run.date,
        from: run.times[0],
        to: end,
        participants: 5,
      });
      expect(response.status()).toBe(201);
    });

    await test.step("«Aprobă» arată că intervalul a fost rezervat între timp", async () => {
      const row = await findRow(professor, purpose);
      await row.getByRole("button", { name: "Aprobă" }).click();
      await expect(
        professor.getByText(
          "Intervalul a fost rezervat între timp, așa că cererea nu mai poate fi aprobată.",
          { exact: false },
        ),
      ).toBeVisible();
    });

    await test.step("cererea rămâne în așteptare, pentru a putea fi respinsă", async () => {
      await expect(
        professor.getByRole("row").filter({ hasText: purpose }),
      ).toHaveCount(1);
      await openMyBookings(student);
      const row = await findRow(student, purpose);
      await expect(row).toContainText("În așteptare");
    });

    await student.context().close();
    await professor.context().close();
  });
});
