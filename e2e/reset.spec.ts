import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test, expect, row, idOf } from "./fixtures";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

test("npm run seed brings back the sample data, and the open tab shows it on return", async ({ page, api }) => {
  await api.delete(`/api/organizations/${await idOf(api, "organizations", "Copperleaf Hotels")}`);
  await page.goto("/organizations");
  await expect(page.getByTestId("row-count")).toHaveText("14 organizations");

  // The same command as npm run seed, pointed at the tests' own database.
  execFileSync("uv", ["run", "-m", "backend.seed"], {
    cwd: ROOT,
    env: { ...process.env, ACCOUNTABLE_DB: "data/e2e.db" },
    stdio: "pipe",
    shell: process.platform === "win32",
  });

  // Coming back to the tab fetches again; no manual refresh.
  // TanStack Query listens for visibilitychange on window.
  await page.evaluate(() => window.dispatchEvent(new Event("visibilitychange")));
  await expect(page.getByTestId("row-count")).toHaveText("15 organizations");
  await expect(row(page, "Copperleaf Hotels")).toBeVisible();
});
