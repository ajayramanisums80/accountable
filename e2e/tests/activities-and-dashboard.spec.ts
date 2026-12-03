import { expect, test } from "@playwright/test";

function offsetISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

test("Logging activities, Dashboard overdue follow-up completion, and zero-match empty states", async ({
  page,
}) => {
  // Open first deal and log an overdue follow-up and an upcoming follow-up
  await page.goto("/deals");
  const firstDealLink = page.locator("tbody tr a.entity-link").first();
  const dealName = (await firstDealLink.textContent())!.trim();
  await firstDealLink.click();

  await page.getByRole("button", { name: "Log activity" }).click();
  let dialog = page.getByRole("dialog");
  await dialog.getByLabel("Type *").selectOption("call");
  await dialog.getByLabel("Description *").fill("Overdue follow-up check E2E");
  await dialog.getByLabel("Follow-up date").fill(offsetISO(-2));
  await dialog.getByRole("button", { name: "Log activity" }).click();
  await expect(page.getByText("Overdue follow-up check E2E")).toBeVisible();

  await page.getByRole("button", { name: "Log activity" }).click();
  dialog = page.getByRole("dialog");
  await dialog.getByLabel("Type *").selectOption("email");
  await dialog.getByLabel("Description *").fill("Upcoming follow-up check E2E");
  await dialog.getByLabel("Follow-up date").fill(offsetISO(3));
  await dialog.getByRole("button", { name: "Log activity" }).click();
  await expect(page.getByText("Upcoming follow-up check E2E")).toBeVisible();

  // Return to Dashboard and mark the overdue follow-up done directly
  await page.goto("/");
  const followUpsRegion = page.getByRole("region", { name: "Open follow-ups" });
  await expect(followUpsRegion.getByText("Overdue follow-up check E2E")).toBeVisible();
  await expect(followUpsRegion.getByText("Upcoming follow-up check E2E")).toBeVisible();

  await followUpsRegion
    .getByRole("button", { name: "Mark follow-up done: Overdue follow-up check E2E" })
    .click();
  await expect(followUpsRegion.getByText("Overdue follow-up check E2E")).not.toBeVisible();

  // Reload Dashboard and verify completion persists
  await page.reload();
  await expect(
    page.getByRole("region", { name: "Open follow-ups" }).getByText("Overdue follow-up check E2E")
  ).not.toBeVisible();

  // Verify completion reflects in the Deal timeline
  await page.goto("/deals");
  await page.getByRole("link", { name: dealName }).click();
  const completedItem = page.locator(".timeline-item", { hasText: "Overdue follow-up check E2E" });
  await expect(completedItem).toContainText("Completed");

  // Empty-state UI with direct Clear action on zero search hits
  await page.goto("/deals");
  await page.getByPlaceholder(/Search deals/i).fill("zzz-no-such-deal-xyz");
  await expect(page.getByText("No matching deals")).toBeVisible();
  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(page.locator("tbody tr").first()).toBeVisible();
});
