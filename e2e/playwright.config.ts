import os from "node:os";
import path from "node:path";
import { defineConfig } from "@playwright/test";

const e2eDbPath =
  process.env.E2E_DB_PATH ||
  path.join(os.tmpdir(), `accountable-e2e-${process.pid}.db`);
const backendPort = process.env.E2E_BACKEND_PORT || "18110";
const frontendPort = process.env.E2E_FRONTEND_PORT || "15280";

export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 45_000,
  expect: {
    timeout: 8_000,
  },
  outputDir: path.resolve(__dirname, "../test-results"),
  reporter: [
    ["list"],
    [
      "html",
      {
        open: "never",
        outputFolder: path.resolve(__dirname, "../playwright-report"),
      },
    ],
  ],
  use: {
    baseURL: `http://127.0.0.1:${frontendPort}`,
    channel: "chrome",
    headless: true,
    viewport: { width: 1280, height: 800 },
    trace: "retain-on-failure",
  },
  webServer: {
    command: "node scripts/run-dev.mjs",
    cwd: path.resolve(__dirname, ".."),
    url: `http://127.0.0.1:${frontendPort}`,
    reuseExistingServer: false,
    timeout: 45_000,
    env: {
      ...process.env,
      ACCOUNTABLE_DB_PATH: e2eDbPath,
      ACCOUNTABLE_BACKEND_PORT: backendPort,
      ACCOUNTABLE_FRONTEND_PORT: frontendPort,
      ACCOUNTABLE_NO_RELOAD: "1",
    },
  },
});
