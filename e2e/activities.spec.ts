import { test, expect, row, toast, dialog, idOf, serverToday, showDate, addDays } from "./fixtures";

test("log an activity with a follow-up on a deal; it shows on both timelines and in last activity straight away", async ({
  page,
  api,
}) => {
  const today = await serverToday(api);
  await page.goto(`/deals/${await idOf(api, "deals", "Keycard system")}`);
  const form = page.getByRole("form", { name: "Log activity" });
  await form.getByRole("button", { name: "Call" }).click();
  await form.getByLabel("Description").fill("Agreed the install date");
  await form.getByLabel("Follow-up date").fill(addDays(today, 3));
  await form.getByRole("button", { name: "Log activity" }).click();
  await expect(toast(page).filter({ hasText: "Activity logged" })).toBeVisible();
  const first = page.getByTestId("timeline-entry").first();
  await expect(first).toContainText("Agreed the install date");
  await expect(first).toContainText(`Follow up ${showDate(addDays(today, 3))}`);
  await expect(form.getByLabel("Description")).toHaveValue("");

  // The deal's main contact gets it too, newest first.
  await page.goto(`/contacts/${await idOf(api, "contacts", "James O'Neill")}`);
  await expect(page.getByTestId("timeline-entry").first()).toContainText("Agreed the install date");

  await page.getByRole("navigation", { name: "Sections" }).getByRole("link", { name: "Contacts" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Contacts" })).toBeVisible();
  await expect(row(page, "James O'Neill")).toContainText(showDate(today));
  await page.getByRole("navigation", { name: "Sections" }).getByRole("link", { name: "Organizations" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Organizations" })).toBeVisible();
  await expect(row(page, "Copperleaf Hotels")).toContainText(showDate(today));
});

test("log from an organization's page with About", async ({ page, api }) => {
  await page.goto(`/organizations/${await idOf(api, "organizations", "Copperleaf Hotels")}`);
  const form = page.getByRole("form", { name: "Log activity" });
  await form.getByLabel("Description").fill("Met at the trade show");
  await form.getByRole("button", { name: "Log activity" }).click();
  await expect(form.getByText("Pick a contact or deal")).toBeVisible();
  await form.getByLabel("About").selectOption({ label: "Chloe Dubois" });
  await form.getByRole("button", { name: "Log activity" }).click();
  const first = page.getByTestId("timeline-entry").first();
  await expect(first).toContainText("Met at the trade show");
  await expect(first.getByTestId("entry-about")).toHaveText("Chloe Dubois");

  await page.goto(`/contacts/${await idOf(api, "contacts", "Chloe Dubois")}`);
  await expect(page.getByTestId("timeline-entry").first()).toContainText("Met at the trade show");
});

test("edit and delete a logged activity", async ({ page, api }) => {
  await page.goto(`/contacts/${await idOf(api, "contacts", "Zoe Adams")}`);
  const entry = page.getByTestId("timeline-entry").first();
  const before = await entry.locator(".entry-text").textContent();
  await entry.getByRole("button", { name: "Edit activity" }).click();
  const form = dialog(page, "Edit activity");
  await form.getByLabel("Description").fill("Asked for a quote by Friday");
  await form.getByRole("button", { name: "Save activity" }).click();
  await expect(form).toBeHidden();
  await expect(entry).toContainText("Asked for a quote by Friday");
  expect(before).not.toBe("Asked for a quote by Friday");

  await entry.getByRole("button", { name: "Delete activity" }).click();
  await dialog(page, "Delete activity").getByRole("button", { name: "Delete activity" }).click();
  await expect(toast(page).filter({ hasText: "Activity deleted" })).toBeVisible();
  await expect(page.getByText("No activity yet")).toBeVisible();
});

test("mark a follow-up done, then not done again, from a timeline", async ({ page, api }) => {
  await page.goto(`/deals/${await idOf(api, "deals", "Warehouse sensors")}`);
  const entry = page.getByTestId("timeline-entry").filter({ hasText: "Chase the signed order form" });
  await entry.getByRole("checkbox", { name: "Mark done" }).click();
  await expect(toast(page).filter({ hasText: "Follow-up marked done" })).toBeVisible();
  await expect(entry.getByRole("checkbox", { name: "Mark not done" })).toBeChecked();
  await entry.getByRole("checkbox", { name: "Mark not done" }).click();
  await expect(entry.getByRole("checkbox", { name: "Mark done" })).not.toBeChecked();
});

test("stage entries look different and have no edit or delete", async ({ page, api }) => {
  await page.goto(`/deals/${await idOf(api, "deals", "Keycard system")}`);
  const auto = page.locator('[data-entry="auto"]');
  await expect(auto.first()).toContainText("Moved from");
  expect(await auto.count()).toBeGreaterThan(0);
  for (const entry of await auto.all()) {
    await expect(entry.getByRole("button")).toHaveCount(0);
    await expect(entry.locator(".entry-text")).toHaveCSS("font-style", "italic");
  }
  await expect(
    page.locator('[data-entry="logged"]').first().getByRole("button", { name: "Edit activity" }),
  ).toBeVisible();
});
