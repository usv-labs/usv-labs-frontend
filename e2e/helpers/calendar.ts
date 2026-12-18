import { expect, type Locator, type Page } from "@playwright/test";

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

export type FreeRun = {
  /** Day name as the grid shows it, e.g. "Sâmbătă". */
  day: string;
  /** Calendar date of that day, YYYY-MM-DD (local time). */
  date: string;
  /** 0 = the current week, 1 = the next week. */
  week: 0 | 1;
  /** Slot start times, e.g. ["10:00", "10:30", "11:00"]. */
  times: string[];
};

/** Opens a lab's calendar from the labs list, like a user would. */
export async function openLabCalendar(page: Page, code: string) {
  await page.goto("/labs");
  await page.getByRole("searchbox", { name: "Caută laboratoare" }).fill(code);
  await page
    .getByRole("button", { name: `Detaliile laboratorului ${code}` })
    .click();
  await page
    .getByRole("button", { name: "Vezi calendarul și rezervă" })
    .click();
  await expect(page).toHaveURL(/\/calendar$/);
  await waitForGrid(page);
}

/** The week grid has loaded once its slots are there. */
async function waitForGrid(page: Page) {
  await expect(
    page.getByRole("button", { name: /^\S+ \d\d:\d\d$/ }).first(),
  ).toBeAttached();
}

/** One slot of the visible week ("Sâmbătă" + "10:00"). */
export function slot(page: Page, day: string, time: string): Locator {
  return page.getByRole("button", { name: `${day} ${time}`, exact: true });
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

function isoDate(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Date of `day` in the current (week 0) or next (week 1) grid week. */
function dateOf(day: string, week: 0 | 1) {
  const today = new Date();
  const todayIndex = WEEK.indexOf(DAYS[today.getDay()]);
  const date = new Date(today);
  date.setDate(today.getDate() + WEEK.indexOf(day) - todayIndex + week * 7);
  return isoDate(date);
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
async function runOnDay(page: Page, day: string, week: 0 | 1, length: number) {
  const times = await freeTimes(page, day);
  for (let i = 0; i + length <= times.length; i++) {
    const run = times.slice(i, i + length);
    const consecutive = run.every(
      (time, k) => k === 0 || minutes(time) - minutes(run[k - 1]) === 30,
    );
    if (consecutive) {
      return { day, date: dateOf(day, week), week, times: run } as FreeRun;
    }
  }
  return null;
}

/**
 * Finds `length` consecutive free slots from tomorrow on, in this week or
 * the next, so the test does not depend on what earlier runs booked. Leaves
 * the grid on the week where it found them.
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
    const run = await runOnDay(page, day, 0, length);
    if (run) return run;
  }
  await page.getByRole("button", { name: "Săptămâna următoare" }).click();
  await waitForGrid(page);
  for (const day of WEEK) {
    const run = await runOnDay(page, day, 1, length);
    if (run) return run;
  }
  throw new Error(`No ${length} consecutive free slots in the next two weeks`);
}

/** After a reload the grid shows this week again: go back to the run's week. */
export async function showWeekOf(page: Page, run: FreeRun) {
  await waitForGrid(page);
  if (run.week === 1) {
    await page.getByRole("button", { name: "Săptămâna următoare" }).click();
    await waitForGrid(page);
  }
}

/** Presses on the slot at `fromTime` and drags to the one at `toTime`. */
export async function drag(
  page: Page,
  day: string,
  fromTime: string,
  toTime: string,
) {
  const first = slot(page, day, fromTime);
  // an occupied target is not a button: count without waiting for it
  const last = slot(page, day, toTime);
  const lastExists = (await last.count()) > 0;
  // the grid scrolls: both ends must be on screen for the mouse to reach
  // them. Centre the start slot, so a short drag down always fits.
  if (lastExists) await last.scrollIntoViewIfNeeded();
  await first.evaluate((el) =>
    el.scrollIntoView({ block: "center", behavior: "instant" }),
  );
  const from = await first.boundingBox();
  if (!from) throw new Error("Start slot is not visible");
  // with no element to aim at, move down one slot height per 30 minutes
  const to = (lastExists && (await last.boundingBox())) || {
    ...from,
    y: from.y + from.height * ((minutes(toTime) - minutes(fromTime)) / 30),
  };
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, {
    steps: 12,
  });
  await page.mouse.up();
}

/** Selects a whole free run by dragging from its first to its last slot. */
export async function dragSelect(page: Page, run: FreeRun) {
  await drag(page, run.day, run.times[0], run.times[run.times.length - 1]);
}
