import { spawn, type ChildProcess } from "node:child_process";
import { rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test, expect, idOf, dialog } from "./fixtures";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const RESTART_PORT = 8102;
const RESTART_DB = join(ROOT, "data", "e2e-restart.db");

test("changes survive a reload", async ({ page, api }) => {
  await page.goto(`/organizations/${await idOf(api, "organizations", "Saltmarsh Marine")}`);
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  const form = dialog(page, "Edit organization");
  await form.getByLabel("Notes").fill("Ask for the harbour office.");
  await form.getByRole("button", { name: "Save organization" }).click();
  await expect(page.getByText("Ask for the harbour office.")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Ask for the harbour office.")).toBeVisible();
});

function startBackend(): ChildProcess {
  return spawn("uv", ["run", "uvicorn", "backend.main:app", "--host", "127.0.0.1", "--port", String(RESTART_PORT)], {
    cwd: ROOT,
    env: { ...process.env, ACCOUNTABLE_DB: RESTART_DB },
    stdio: "ignore",
    detached: process.platform !== "win32",
    shell: process.platform === "win32",
  });
}

async function stopBackend(child: ChildProcess) {
  const exited = new Promise((resolve) => child.once("exit", resolve));
  if (process.platform === "win32") spawn("taskkill", ["/pid", String(child.pid), "/t", "/f"]);
  else process.kill(-child.pid!, "SIGTERM");
  await exited;
}

async function waitForHealth(request: import("@playwright/test").APIRequestContext) {
  await expect
    .poll(
      async () => {
        try {
          return (await request.get(`http://127.0.0.1:${RESTART_PORT}/api/health`)).ok();
        } catch {
          return false;
        }
      },
      { timeout: 30_000 },
    )
    .toBe(true);
}

test("changes survive a backend restart", async ({ request }) => {
  rmSync(RESTART_DB, { force: true });
  let backend = startBackend();
  try {
    await waitForHealth(request);
    const created = await request.post(`http://127.0.0.1:${RESTART_PORT}/api/organizations`, {
      data: { name: "Survivor Inc" },
    });
    expect(created.status()).toBe(201);
    await stopBackend(backend);

    backend = startBackend();
    await waitForHealth(request);
    const names = (await (await request.get(`http://127.0.0.1:${RESTART_PORT}/api/organizations`)).json()).map(
      (o: { name: string }) => o.name,
    );
    expect(names).toContain("Survivor Inc");
    expect(names).toHaveLength(16);
  } finally {
    await stopBackend(backend);
    rmSync(RESTART_DB, { force: true });
  }
});
