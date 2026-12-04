import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { expect, test } from "@playwright/test";

const ROOT_DIR = path.resolve(__dirname, "../..");

interface DevRunnerHandle {
  proc: ChildProcess;
  logs: () => string;
}

async function waitForServer(
  url: string,
  runner: DevRunnerHandle,
): Promise<void> {
  for (let i = 0; i < 120; i++) {
    if (runner.proc.exitCode !== null || runner.proc.signalCode !== null) {
      throw new Error(
        `run-dev.mjs exited early (code=${runner.proc.exitCode}, signal=${runner.proc.signalCode}):\n${runner.logs()}`,
      );
    }
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for ${url}\n${runner.logs()}`);
}

function startDevRunner(
  dbPath: string,
  backendPort: string,
  frontendPort: string,
): DevRunnerHandle {
  const chunks: string[] = [];
  const proc = spawn("node", ["scripts/run-dev.mjs"], {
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
  proc.stdout?.on("data", (d: Buffer) => chunks.push(d.toString()));
  proc.stderr?.on("data", (d: Buffer) => chunks.push(d.toString()));
  return { proc, logs: () => chunks.join("") };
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
  frontendUrl: string,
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
  await Promise.all([
    waitForPortClosed(healthUrl),
    waitForPortClosed(frontendUrl),
  ]);
}

test("Clean boot via run-dev.mjs, persistence across server restart, seed --reset, and failing suite exit code", async ({
  page,
}) => {
  test.slow();
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "accountable-boot-"));
  const dbPath = path.join(tempDir, "fresh.db");

  const boot1 = {
    backendPort: "18125",
    frontendPort: "15295",
    baseUrl: "http://127.0.0.1:15295",
    healthUrl: "http://127.0.0.1:18125/api/health",
    proxyHealthUrl: "http://127.0.0.1:15295/api/health",
  };
  let runner = startDevRunner(dbPath, boot1.backendPort, boot1.frontendPort);
  try {
    await waitForServer(boot1.healthUrl, runner);
    await waitForServer(boot1.proxyHealthUrl, runner);

    // 1. Clean boot populates sample data automatically
    await page.goto(boot1.baseUrl, { waitUntil: "domcontentloaded" });
    await expect(
      page.getByRole("heading", { name: "Sales overview" }),
    ).toBeVisible({
      timeout: 20_000,
    });
    await expect(
      page
        .getByRole("region", { name: "Recent activity" })
        .getByText("Northstar Line A Deployment")
        .first(),
    ).toBeVisible();

    await page.goto(`${boot1.baseUrl}/organizations`, {
      waitUntil: "domcontentloaded",
    });
    await page.getByRole("button", { name: "Add organization" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Name *").fill("Restart Persistence Org");
    await dialog.getByRole("button", { name: "Create organization" }).click();
    await expect(
      page.getByRole("link", { name: "Restart Persistence Org" }),
    ).toBeVisible();
  } finally {
    await stopDevRunner(runner.proc, boot1.healthUrl, boot1.baseUrl);
  }

  // 2. Restart run-dev.mjs against the SAME temp SQLite DB and verify persistence
  const boot2 = {
    backendPort: "18126",
    frontendPort: "15296",
    baseUrl: "http://127.0.0.1:15296",
    healthUrl: "http://127.0.0.1:18126/api/health",
    proxyHealthUrl: "http://127.0.0.1:15296/api/health",
  };
  runner = startDevRunner(dbPath, boot2.backendPort, boot2.frontendPort);
  try {
    await waitForServer(boot2.healthUrl, runner);
    await waitForServer(boot2.proxyHealthUrl, runner);

    await page.goto(`${boot2.baseUrl}/organizations`, {
      waitUntil: "domcontentloaded",
    });
    await page
      .getByPlaceholder(/Search organizations/i)
      .fill("Restart Persistence");
    await expect(
      page.getByRole("link", { name: "Restart Persistence Org" }),
    ).toBeVisible();
  } finally {
    await stopDevRunner(runner.proc, boot2.healthUrl, boot2.baseUrl);
  }

  // 3. Verify seed --reset restores sample data cleanly
  const seedRun = spawnSync(
    "uv",
    ["run", "python", "-m", "backend.app.db.seed", "--reset"],
    {
      cwd: ROOT_DIR,
      env: { ...process.env, ACCOUNTABLE_DB_PATH: dbPath },
      encoding: "utf8",
    },
  );
  expect(seedRun.status).toBe(0);

  const boot3 = {
    backendPort: "18127",
    frontendPort: "15297",
    baseUrl: "http://127.0.0.1:15297",
    healthUrl: "http://127.0.0.1:18127/api/health",
    proxyHealthUrl: "http://127.0.0.1:15297/api/health",
  };
  runner = startDevRunner(dbPath, boot3.backendPort, boot3.frontendPort);
  try {
    await waitForServer(boot3.healthUrl, runner);
    await waitForServer(boot3.proxyHealthUrl, runner);
    await page.goto(`${boot3.baseUrl}/organizations`, {
      waitUntil: "domcontentloaded",
    });
    await page
      .getByPlaceholder(/Search organizations/i)
      .fill("Restart Persistence");
    await expect(page.getByText("No matching organizations")).toBeVisible();
  } finally {
    await stopDevRunner(runner.proc, boot3.healthUrl, boot3.baseUrl);
    fs.rmSync(tempDir, { recursive: true, force: true });
  }

  // 4. Verify failing sub-suite propagates non-zero exit code through npm script runner
  const failCheck = spawnSync(
    "npm",
    ["run", "test:backend", "--", "backend/tests/does_not_exist.py"],
    {
      cwd: ROOT_DIR,
      encoding: "utf8",
    },
  );
  expect(failCheck.status).not.toBe(0);
});
