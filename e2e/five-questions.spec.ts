import { test, expect, row } from "./fixtures";
import type { Locator, Page } from "@playwright/test";

// Each of the problem's five questions is answered within two clicks from
// the dashboard. Every click goes through click(), which counts it.
function counter(page: Page) {
  let clicks = 0;
  return {
    click: async (target: Locator) => {
      clicks += 1;
      await target.click();
    },
    get count() {
      return clicks;
    },
    reset: async () => {
      clicks = 0;
      await page.goto("/");
      await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
    },
  };
}

test("each of the five questions is answered within two clicks from the dashboard", async ({ page }) => {
  const clicks = counter(page);
  const rail = page.getByRole("navigation", { name: "Sections" });

  // 1. Which companies we deal with.
  await clicks.reset();
  await clicks.click(rail.getByRole("link", { name: "Organizations" }));
  await expect(page.getByTestId("row-count")).toHaveText("15 organizations");
  expect(clicks.count).toBeLessThanOrEqual(2);

  // 2. Who our contacts are.
  await clicks.reset();
  await clicks.click(rail.getByRole("link", { name: "Contacts" }));
  await expect(page.getByTestId("row-count")).toHaveText("40 contacts");
  expect(clicks.count).toBeLessThanOrEqual(2);

  // 3. What's in the pipeline: on the dashboard itself, and the board in one click.
  await clicks.reset();
  await expect(page.getByTestId("figure-open-pipeline")).toBeVisible();
  await clicks.click(rail.getByRole("link", { name: "Pipeline" }));
  await expect(page.getByTestId("board")).toBeVisible();
  expect(clicks.count).toBeLessThanOrEqual(2);

  // 4. What happened last with a customer: last activity in one click, the timeline in two.
  await clicks.reset();
  await clicks.click(rail.getByRole("link", { name: "Contacts" }));
  await expect(row(page, "Aisha Karim")).toContainText(/\w{3} \d{1,2}, \d{4}/);
  await clicks.click(row(page, "Aisha Karim"));
  await expect(page.getByTestId("timeline-entry").first()).toBeVisible();
  expect(clicks.count).toBeLessThanOrEqual(2);

  // 5. What needs doing next: the dashboard's follow-ups, no clicks.
  await clicks.reset();
  await expect(page.getByTestId("follow-ups")).toBeVisible();
  await expect(page.getByTestId("follow-up").first()).toBeVisible();
  expect(clicks.count).toBe(0);
});
