import { basename } from "node:path";

import {
  type APIRequestContext,
  type Browser,
  type Page,
  test,
} from "@playwright/test";

import type { Account } from "./accounts";
import { apiToken, bucharestTime, labId } from "./api";

const API = process.env.E2E_API_URL ?? "http://127.0.0.1:8000/api/v1";

/**
 * Sends a reservation request as `account` through the API (a student's
 * request is PENDING), to prepare a test without clicking through the form.
 */
export async function sendRequest(
  request: APIRequestContext,
  account: Account,
  booking: {
    lab: string;
    date: string;
    from: string;
    to: string;
    participants: number;
    purpose: string;
  },
) {
  const token = await apiToken(request, account);
  return request.post(`${API}/reservations`, {
    headers: { Authorization: `Bearer ${token}` },
    data: {
      laboratory_id: await labId(request, booking.lab),
      start_at: bucharestTime(booking.date, booking.from),
      end_at: bucharestTime(booking.date, booking.to),
      participants: booking.participants,
      purpose: booking.purpose,
    },
  });
}

/**
 * A page in its own browser context, logged in with a saved session, so one
 * test can switch between the student and the professor.
 */
export async function pageWithSession(
  browser: Browser,
  storageState: string,
): Promise<Page> {
  // Playwright records only the pages it opens itself: in a demo run
  // (E2E_DEMO=1) record these too, one folder per user, e.g. video-student
  const who = basename(storageState, ".json");
  let recordVideo;
  if (process.env.E2E_DEMO) {
    const dir = test.info().outputPath(`video-${who}`);
    recordVideo = { dir, size: { width: 1280, height: 720 } };
    // tells e2e/demo/make-video.mjs which test this window belongs to
    await test.info().attach(`demo-window:${who}`, {
      body: dir,
      contentType: "text/plain",
    });
  }
  const context = await browser.newContext({ storageState, recordVideo });
  return context.newPage();
}
