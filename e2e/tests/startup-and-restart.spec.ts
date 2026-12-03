import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { expect, test } from "@playwright/test";

const ROOT_DIR = path.resolve(__dirname, "../..");

async function waitForServer(url: string): Promise<void> {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

function startDevRunner(dbPath: string, backendPort: string, frontendPort: string): ChildProcess {
  return spawn("node", ["scripts/run-dev.mjs"], {
    cwd: ROOT_DIR,
    env: {
      ...process.env,
      ACCOUNTABLE_DB_PATH: dbPath,
      ACCOUNTABLE_BACKEND_PORT: backendPort,
      ACCOUNTABLE_FRONTEND_PORT: frontendPort,
      ACCOUNTABLE_NO_RELOAD: "1",
    },
    stdio: "pipe",
  });
}

async function waitForPortClosed(url: string): Promise<void> {
  for (let i = 0; i < 40; i++) {
    try {
      await fetch(url);
      await new Promise((r) => setTimeout(r, 150));
    } catch {
      return;
    }
  }
}

async function stopDevRunner(
  proc: ChildProcess,
  healthUrl: string,
  frontendUrl: string
): Promise<void> {
  if (proc.exitCode === null && proc.signalCode === null) {
    await new Promise<void>((resolve) => {
      proc.once("exit", () => resolve());
      proc.kill("SIGTERM");
      setTimeout(() => {
        if (proc.exitCode === null) proc.kill("SIGKILL");
        resolve();
      }, 4000).unref();
    });
  }
  await Promise.all([waitForPortClosed(healthUrl), waitForPortClosed(frontendUrl)]);
}

test("Clean boot via run-dev.mjs, persistence across server restart, seed --reset, and failing suite exit code", async ({
  page,
}) => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "accountable-boot-"));
  const dbPath = path.join(tempDir, "fresh.db");
  const backendPort = "18125";
  const frontendPort = "15295";
  const baseUrl = `http://127.0.0.1:${frontendPort}`;

  const healthUrl = `http://127.0.0.1:${backendPort}/api/health`;
  const proxyHealthUrl = `${baseUrl}/api/health`;

  let proc = startDevRunner(dbPath, backendPort, frontendPort);
  try {
    await waitForServer(healthUrl);
    await waitForServer(proxyHealthUrl);

    // 1. Clean boot populates sample data automatically
    await page.goto(baseUrl, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "Sales overview" })).toBeVisible();
    await expect(
      page.getByRole("region", { name: "Recent activity" }).getByText("Northstar Line A Deployment").first()
    ).toBeVisible();

    await page.goto(`${baseUrl}/organizations`, { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "Add organization" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Name *").fill("Restart Persistence Org");
    await dialog.getByRole("button", { name: "Create organization" }).click();
    await expect(page.getByRole("link", { name: "Restart Persistence Org" })).toBeVisible();
  } finally {
    await stopDevRunner(proc, healthUrl, baseUrl);
  }

  // 2. Restart run-dev.mjs against the SAME temp SQLite DB and verify persistence
  proc = startDevRunner(dbPath, backendPort, frontendPort);
  try {
    await waitForServer(healthUrl);
    await waitForServer(proxyHealthUrl);

    await page.goto(`${baseUrl}/organizations`, { waitUntil: "domcontentloaded" });
    await page.getByPlaceholder(/Search organizations/i).fill("Restart Persistence");
    await expect(page.getByRole("link", { name: "Restart Persistence Org" })).toBeVisible();
  } finally {
    await stopDevRunner(proc, healthUrl, baseUrl);
  }

  // 3. Verify seed --reset restores sample data cleanly
  const seedRun = spawnSync(
    "uv",
    ["run", "python", "-m", "backend.app.db.seed", "--reset"],
    {
      cwd: ROOT_DIR,
      env: { ...process.env, ACCOUNTABLE_DB_PATH: dbPath },
      encoding: "utf8",
    }
  );
  expect(seedRun.status).toBe(0);

  proc = startDevRunner(dbPath, backendPort, frontendPort);
  try {
    await waitForServer(healthUrl);
    await waitForServer(proxyHealthUrl);
    await page.goto(`${baseUrl}/organizations`, { waitUntil: "domcontentloaded" });
    await page.getByPlaceholder(/Search organizations/i).fill("Restart Persistence");
    await expect(page.getByText("No matching organizations")).toBeVisible();
  } finally {
    await stopDevRunner(proc, healthUrl, baseUrl);
    fs.rmSync(tempDir, { recursive: true, force: true });
  }

  // 4. Verify failing sub-suite propagates non-zero exit code through npm script runner
  const failCheck = spawnSync("npm", ["run", "test:backend", "--", "backend/tests/does_not_exist.py"], {
    cwd: ROOT_DIR,
    encoding: "utf8",
  });
  expect(failCheck.status).not.toBe(0);
});
