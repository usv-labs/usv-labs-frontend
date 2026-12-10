import { expect, type Page } from "@playwright/test";

/** Day names as the week grid labels its slots ("Sâmbătă 10:00"). */
const DAYS = [
  "Duminică",
  "Luni",
  "Marți",
  "Miercuri",
  "Joi",
  "Vineri",
  "Sâmbătă",
];

/** Order of the days in the week grid (it starts on Monday). */
const WEEK = [...DAYS.slice(1), DAYS[0]];

export type FreeRun = { day: string; times: string[] };

/** Opens a lab's calendar from the labs list, like a user would. */
export async function openLabCalendar(page: Page, code: string) {
  await page.goto("/labs");
  await page.getByPlaceholder("Caută după nume sau sală…").fill(code);
  await page
    .getByRole("button", { name: `Detaliile laboratorului ${code}` })
    .click();
  await page
    .getByRole("button", { name: "Vezi calendarul și rezervă" })
    .click();
  await expect(page).toHaveURL(/\/calendar$/);
  // the week grid has loaded once its slots are there
  await expect(
    page.getByRole("button", { name: /^\S+ \d\d:\d\d$/ }).first(),
  ).toBeAttached();
}

function minutes(time: string) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

/** "10:00" + 30 min → "10:30". */
export function addMinutes(time: string, delta: number) {
  const total = minutes(time) + delta;
  const h = String(Math.floor(total / 60)).padStart(2, "0");
  const m = String(total % 60).padStart(2, "0");
  return `${h}:${m}`;
}

/** Free (enabled) slot times of one day in the visible week, in order. */
async function freeTimes(page: Page, day: string) {
  const labels = await page
    .getByRole("button", { name: new RegExp(`^${day} \\d\\d:\\d\\d$`) })
    .evaluateAll((buttons) =>
      buttons
        .filter((b) => !(b as HTMLButtonElement).disabled)
        .map((b) => b.getAttribute("aria-label") ?? b.textContent ?? ""),
    );
  return labels.map((label) => label.slice(day.length + 1));
}

/** First run of `length` consecutive free slots on one day, if any. */
async function runOnDay(page: Page, day: string, length: number) {
  const times = await freeTimes(page, day);
  for (let i = 0; i + length <= times.length; i++) {
    const run = times.slice(i, i + length);
    const consecutive = run.every(
      (time, k) => k === 0 || minutes(time) - minutes(run[k - 1]) === 30,
    );
    if (consecutive) return { day, times: run };
  }
  return null;
}

/**
 * Finds `length` consecutive free slots from tomorrow on, in this week or
 * the next, so the test does not depend on what earlier runs booked.
 */
export async function findFreeRun(
  page: Page,
  length: number,
): Promise<FreeRun> {
  const tomorrow = DAYS[(new Date().getDay() + 1) % 7];
  // tomorrow is in the next week when today is Sunday
  const daysThisWeek =
    tomorrow === "Luni" ? [] : WEEK.slice(WEEK.indexOf(tomorrow));
  for (const day of daysThisWeek) {
    const run = await runOnDay(page, day, length);
    if (run) return run;
  }
  await page.getByRole("button", { name: "Săptămâna următoare" }).click();
  for (const day of WEEK) {
    await expect(
      page
        .getByRole("button", { name: new RegExp(`^${day} \\d\\d:\\d\\d$`) })
        .first(),
    ).toBeAttached();
    const run = await runOnDay(page, day, length);
    if (run) return run;
  }
  throw new Error(`No ${length} consecutive free slots in the next two weeks`);
}

/** Selects slots by pressing on the first and dragging to the last one. */
export async function dragSelect(page: Page, run: FreeRun) {
  const slot = (time: string) =>
    page.getByRole("button", { name: `${run.day} ${time}`, exact: true });
  const first = slot(run.times[0]);
  const last = slot(run.times[run.times.length - 1]);
  // the grid scrolls: both ends must be on screen for the mouse to reach them
  await last.scrollIntoViewIfNeeded();
  await first.scrollIntoViewIfNeeded();
  const from = await first.boundingBox();
  const to = await last.boundingBox();
  if (!from || !to) throw new Error("Slots are not visible");
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, {
    steps: 10,
  });
  await page.mouse.up();
}
