import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests (Playwright). They drive the real app like a user, so
 * they start both servers in production mode (see README → Teste
 * end-to-end); only the database (Docker) must be running and seeded.
 *
 * - frontend: `next build` + `next start`, the code users get. Set
 *   E2E_DEV=1 to use `pnpm dev` instead (faster while writing a test).
 * - backend: uvicorn without auto-reload, from E2E_SERVER_DIR (the backend
 *   repo, `../server` by default).
 * Servers that are already running are reused.
 *
 * E2E_DEMO=1 records a demo: one worker, slowed down, a video of every test
 * with the cursor, the clicks and the current step shown on screen.
 */
const dev = !!process.env.E2E_DEV;
const demo = !!process.env.E2E_DEMO;
const serverDir = process.env.E2E_SERVER_DIR ?? "../server";

export default defineConfig({
  testDir: "e2e",
  // test files run in parallel; tests inside a file run in order, unless
  // the file opts in (data-driven files). Files that book use their own lab.
  fullyParallel: false,
  workers: demo ? 1 : process.env.CI ? 2 : 4,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: demo ? 180_000 : 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    // evidence when a test fails (also shown in the HTML report)
    screenshot: "only-on-failure",
    video: demo
      ? {
          mode: "on",
          size: { width: 1280, height: 720 },
          show: {
            actions: {
              duration: 900,
              position: "top-right",
              cursor: "pointer",
            },
            test: { level: "step", position: "bottom" },
          },
        }
      : "retain-on-failure",
    launchOptions: { slowMo: demo ? 300 : 0 },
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
  webServer: [
    {
      name: "API",
      command: "uv run uvicorn app.main:app --host 127.0.0.1 --port 8000",
      cwd: serverDir,
      url: "http://127.0.0.1:8000/",
      reuseExistingServer: true,
      timeout: demo ? 180_000 : 60_000,
    },
    {
      name: "Next",
      command: dev ? "pnpm dev" : "pnpm build && pnpm start --port 3000",
      url: "http://localhost:3000",
      reuseExistingServer: true,
      timeout: 300_000,
    },
  ],
});
