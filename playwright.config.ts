import { defineConfig } from "@playwright/test";

// The end-to-end tests run their own backend and frontend, on ports of their
// own and with a database of their own, so they never touch a running copy
// of the app or your data.
export const E2E_API_PORT = 8100;
export const E2E_WEB_PORT = 5180;

export default defineConfig({
  testDir: "e2e",
  workers: 1,
  fullyParallel: false,
  // A test left with .only would quietly skip all the others, so refuse it.
  forbidOnly: true,
  retries: 0,
  timeout: 30_000,
  expect: { timeout: 7_000 },
  // In CI an HTML report is written too (playwright-report/), and uploaded
  // when the run fails, with the traces and screenshots in test-results/.
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : [["list"]],
  use: {
    channel: "chrome",
    baseURL: `http://localhost:${E2E_WEB_PORT}`,
    viewport: { width: 1440, height: 900 },
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer: [
    {
      command: `uv run uvicorn backend.main:app --host 127.0.0.1 --port ${E2E_API_PORT}`,
      url: `http://127.0.0.1:${E2E_API_PORT}/api/health`,
      env: { ACCOUNTABLE_DB: "data/e2e.db", ACCOUNTABLE_TEST: "1" },
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: "npm run dev --workspace frontend -- --bypass-lock",
      url: `http://localhost:${E2E_WEB_PORT}`,
      env: { FRONTEND_PORT: String(E2E_WEB_PORT), API_PORT: String(E2E_API_PORT) },
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
