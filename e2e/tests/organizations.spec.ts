import { expect, test } from "@playwright/test";

test("Organizations CRUD, duplicate rejection, rolled-up timeline, and delete unlink confirmation", async ({
  page,
}) => {
  await page.goto("/organizations");

  // Create organization
  await page.getByRole("button", { name: "Add organization" }).click();
  let dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name *").fill("Cobalt Freight");
  await dialog.getByLabel("Industry").fill("Shipping");
  await dialog.getByLabel("Website").fill("cobaltfreight.example");
  await dialog.getByRole("button", { name: "Create organization" }).click();

  // Search for created org
  await page.getByPlaceholder(/Search organizations/i).fill("Cobalt");
  await expect(page.getByRole("link", { name: "Cobalt Freight" })).toBeVisible();
  await expect(page.getByRole("link", { name: "https://cobaltfreight.example" })).toBeVisible();

  // Duplicate case-insensitive name rejected
  await page.getByRole("button", { name: "Add organization" }).click();
  dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name *").fill("cobalt freight");
  await dialog.getByRole("button", { name: "Create organization" }).click();
  await expect(dialog.getByText(/already exists/i)).toBeVisible();
  await dialog.getByRole("button", { name: "Cancel" }).click();

  // Open detail page, verify clickable website, add quick Contact + Deal, and check timeline
  await page.getByRole("link", { name: "Cobalt Freight" }).click();
  await expect(page.getByRole("heading", { name: "Cobalt Freight" })).toBeVisible();
  await expect(page.getByRole("link", { name: "https://cobaltfreight.example" })).toHaveAttribute(
    "href",
    "https://cobaltfreight.example"
  );

  // Add contact from Org detail
  await page.getByRole("button", { name: "Add contact" }).click();
  dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name *").fill("Morgan Cobalt");
  await dialog.getByLabel("Email *").fill("morgan@cobaltfreight.example");
  await dialog.getByRole("button", { name: "Create contact" }).click();
  await expect(page.getByRole("link", { name: "Morgan Cobalt" })).toBeVisible();

  // Add deal from Org detail
  await page.getByRole("button", { name: "Add deal" }).click();
  dialog = page.getByRole("dialog");
  await dialog.getByLabel("Deal name *").fill("Cobalt Port System");
  await dialog.getByLabel("Main contact *").selectOption({ label: "Morgan Cobalt" });
  await dialog.getByLabel("Value (USD) *").fill("55000");
  await dialog.getByRole("button", { name: "Create deal" }).click();
  await expect(page.getByRole("link", { name: "Cobalt Port System" })).toBeVisible();

  // Log activity on Morgan Cobalt and verify it rolls up into Cobalt Freight timeline
  await page.getByRole("link", { name: "Morgan Cobalt" }).click();
  await page.getByRole("button", { name: "Log activity" }).first().click();
  dialog = page.getByRole("dialog");
  await dialog.getByLabel("Description *").fill("Discussed port dispatch contract");
  await dialog.getByRole("button", { name: "Log activity" }).click();
  await expect(page.getByText("Discussed port dispatch contract")).toBeVisible();

  await page.getByRole("link", { name: "Cobalt Freight" }).click();
  await expect(page.getByText("Discussed port dispatch contract")).toBeVisible();
  await expect(page.getByText("Contact: Morgan Cobalt")).toBeVisible();

  // Edit organization
  await page.getByRole("button", { name: "Edit" }).first().click();
  dialog = page.getByRole("dialog");
  await dialog.getByLabel("Industry").fill("Maritime Logistics");
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Maritime Logistics")).toBeVisible();

  // Delete organization and confirm unlink counts
  await page.getByRole("button", { name: "Delete" }).first().click();
  dialog = page.getByRole("dialog");
  await expect(dialog.getByText(/unlink 1 contact\(s\) and 1 deal\(s\)/i)).toBeVisible();
  await dialog.getByRole("button", { name: "Delete" }).click();

  await page.waitForURL("**/organizations");

  // Linked Contact and Deal remain without organization ("Unassigned")
  await page.goto("/contacts");
  await page.getByPlaceholder(/Search contacts/i).fill("Morgan Cobalt");
  const contactRow = page.locator("tr", { hasText: "Morgan Cobalt" });
  await expect(contactRow).toContainText("Unassigned");

  await page.goto("/deals");
  await page.getByPlaceholder(/Search deals/i).fill("Cobalt Port System");
  const dealRow = page.locator("tr", { hasText: "Cobalt Port System" });
  await expect(dealRow).toContainText("Unassigned");
});
