import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests (Playwright). They drive the real app, so the backend
 * must be running with a seeded database: see README → Teste end-to-end.
 * The frontend dev server is started here if it is not running already.
 */
export default defineConfig({
  testDir: "e2e",
  // the tests book real slots in one shared database: run them one by one
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    // evidence when a test fails (also shown in the HTML report)
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    trace: "retain-on-failure",
    locale: "ro-RO",
    timezoneId: "Europe/Bucharest",
  },
  projects: [
    // logs in once and saves the sessions (see e2e/auth.setup.ts)
    { name: "setup", testMatch: /auth\.setup\.ts/ },
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
      dependencies: ["setup"],
    },
  ],
  webServer: {
    command: "pnpm dev",
    url: "http://localhost:3000",
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
