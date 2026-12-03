import { expect, test } from "@playwright/test";

test("Contacts CRUD, status filter, duplicate email rejection, and delete cleanup", async ({
  page,
}) => {
  await page.goto("/contacts");

  // Filter by status
  await page.getByRole("button", { name: "Lead", exact: true }).click();
  await expect(page.locator("tbody tr").first()).toBeVisible();
  await page.getByRole("button", { name: "All", exact: true }).click();

  // Create contact
  await page.getByRole("button", { name: "Add contact" }).click();
  let dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name *").fill("Jordan Reyes");
  await dialog.getByLabel("Email *").fill("jordan.reyes@northstar-mfg.example");
  await dialog.getByLabel("Organization *").selectOption({ label: "Northstar Manufacturing" });
  await dialog.getByLabel("Status *").selectOption("lead");
  await dialog.getByRole("button", { name: "Create contact" }).click();

  // Search and verify
  await page.getByPlaceholder(/Search contacts/i).fill("Jordan Reyes");
  await expect(page.getByRole("link", { name: "Jordan Reyes" })).toBeVisible();

  // Duplicate email rejected
  await page.getByRole("button", { name: "Add contact" }).click();
  dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name *").fill("Duplicate Jordan");
  await dialog.getByLabel("Email *").fill("JORDAN.REYES@northstar-mfg.example");
  await dialog.getByLabel("Organization *").selectOption({ label: "Northstar Manufacturing" });
  await dialog.getByRole("button", { name: "Create contact" }).click();
  await expect(dialog.getByText(/already exists/i)).toBeVisible();
  await dialog.getByRole("button", { name: "Cancel" }).click();

  // Create a deal linked to Jordan Reyes
  await page.goto("/deals");
  await page.getByRole("button", { name: "Add deal" }).click();
  dialog = page.getByRole("dialog");
  await dialog.getByLabel("Deal name *").fill("Jordan Sensor Pilot");
  await dialog.getByLabel("Organization *").selectOption({ label: "Northstar Manufacturing" });
  await dialog.getByLabel("Main contact *").selectOption({ label: "Jordan Reyes" });
  await dialog.getByLabel("Value (USD) *").fill("19000");
  await dialog.getByRole("button", { name: "Create deal" }).click();

  // Open Jordan Reyes detail, log activity, edit status
  await page.goto("/contacts");
  await page.getByPlaceholder(/Search contacts/i).fill("Jordan Reyes");
  await page.getByRole("link", { name: "Jordan Reyes" }).click();
  await page.getByRole("button", { name: "Log activity" }).first().click();
  dialog = page.getByRole("dialog");
  await dialog.getByLabel("Description *").fill("Sent onboarding quote");
  await dialog.getByRole("button", { name: "Log activity" }).click();
  await expect(page.getByText("Sent onboarding quote")).toBeVisible();

  await page.getByRole("button", { name: "Edit" }).first().click();
  dialog = page.getByRole("dialog");
  await dialog.getByLabel("Status *").selectOption("qualified");
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await expect(page.locator(".page-head").getByText("Qualified")).toBeVisible();

  // Delete contact & verify cascade warning + Deal main contact unlinked
  await page.getByRole("button", { name: "Delete" }).first().click();
  dialog = page.getByRole("dialog");
  await expect(dialog.getByText(/delete 1 activity\/activities and unlink them from 1 deal/i)).toBeVisible();
  await dialog.getByRole("button", { name: "Delete" }).click();
  await page.waitForURL("**/contacts");

  await page.goto("/deals");
  await page.getByPlaceholder(/Search deals/i).fill("Jordan Sensor Pilot");
  await expect(page.locator("tr", { hasText: "Jordan Sensor Pilot" })).toContainText("Unassigned");
});
