import { test, expect } from "./fixtures";

test("the app opens on the dashboard with the icon rail", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
  const rail = page.getByRole("navigation", { name: "Sections" });
  await expect(rail.getByRole("link", { name: "Dashboard" })).toHaveAttribute("aria-current", "page");
  for (const name of ["Organizations", "Contacts", "Deals", "Pipeline"]) {
    await expect(rail.getByRole("link", { name })).toBeVisible();
  }
});
