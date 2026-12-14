import { test, expect, row, toast, dialog, idOf } from "./fixtures";

const rail = (page: import("@playwright/test").Page) => page.getByRole("navigation", { name: "Sections" });

test("the rail opens each section and marks the current one", async ({ page }) => {
  await page.goto("/");
  for (const [name, path, title] of [
    ["Organizations", "/organizations", "Organizations"],
    ["Contacts", "/contacts", "Contacts"],
    ["Deals", "/deals", "Deals"],
    ["Pipeline", "/pipeline", "Pipeline"],
    ["Dashboard", "/", "Dashboard"],
  ] as const) {
    await rail(page).getByRole("link", { name }).click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await expect(rail(page).getByRole("link", { name })).toHaveAttribute("aria-current", "page");
  }
});

test("each table has its columns, default sort and row count", async ({ page }) => {
  const tables = [
    {
      path: "/organizations",
      columns: ["Name", "Industry", "Website", "Contacts", "Open deals", "Open pipeline", "Last activity"],
      first: "Bluejay Software",
      count: "15 organizations",
    },
    {
      path: "/contacts",
      columns: ["Name", "Organization", "Job title", "Email", "Phone", "Status", "Last activity"],
      first: "Aisha Karim",
      count: "40 contacts",
    },
    {
      path: "/deals",
      columns: ["Name", "Organization", "Main contact", "Stage", "Value", "Probability", "Expected", "Close date"],
      // Soonest close date first: the most overdue open deal.
      first: "Warehouse sensors",
      count: "22 deals",
    },
  ];
  for (const table of tables) {
    await page.goto(table.path);
    const headers = page.locator("thead th").filter({ hasNot: page.locator(".visually-hidden") });
    await expect(headers).toHaveText(table.columns);
    await expect(page.getByTestId("table-row").first()).toContainText(table.first);
    await expect(page.getByTestId("row-count")).toHaveText(table.count);
  }
});

test("clicking a row opens its record, whose URL opens directly, and back returns to the table", async ({ page }) => {
  await page.goto("/organizations");
  await row(page, "Copperleaf Hotels").click();
  await expect(page).toHaveURL(/\/organizations\/\d+$/);
  await expect(page.getByRole("heading", { level: 1, name: "Copperleaf Hotels" })).toBeVisible();
  const url = page.url();

  await page.goBack();
  await expect(page).toHaveURL(/\/organizations$/);
  await expect(page.getByRole("heading", { level: 1, name: "Organizations" })).toBeVisible();

  await page.goto(url);
  await expect(page.getByRole("heading", { level: 1, name: "Copperleaf Hotels" })).toBeVisible();

  await page.goto("/contacts");
  await row(page, "Aisha Karim").click();
  await expect(page.getByRole("heading", { level: 1, name: "Aisha Karim" })).toBeVisible();
  await page.goto("/deals");
  await row(page, "Keycard system").click();
  await expect(page.getByRole("heading", { level: 1, name: "Keycard system" })).toBeVisible();
});

test("deleting from a record page asks first, then returns to its table", async ({ page, api }) => {
  const id = await idOf(api, "deals", "Fleet tracking");
  await page.goto(`/deals/${id}`);
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  const confirm = dialog(page, "Delete deal");
  await expect(confirm).toContainText("Delete Fleet tracking?");
  await expect(confirm.getByTestId("delete-impact")).toContainText("will be deleted");
  await confirm.getByRole("button", { name: "Delete deal" }).click();
  await expect(page).toHaveURL(/\/deals$/);
  await expect(toast(page).filter({ hasText: "Deal deleted" })).toBeVisible();
  await expect(row(page, "Fleet tracking")).toHaveCount(0);
});

test("search, a filter and a sort survive a refresh because they're in the URL", async ({ page }) => {
  await page.goto("/contacts");
  await page.getByRole("searchbox", { name: "Search contacts" }).fill("an");
  await page.getByLabel("Status").selectOption("customer");
  await page.getByRole("button", { name: "Last activity" }).click();
  await expect(page).toHaveURL(/q=an.*sort=last_activity/);
  // Oldest last activity first: the sample data's least recent customer.
  await expect(page.getByTestId("table-row").first()).toContainText("Noah Fischer");
  const before = await page.getByTestId("table-row").allTextContents();
  expect(before.length).toBeGreaterThan(0);

  await page.reload();
  await expect(page.getByRole("searchbox", { name: "Search contacts" })).toHaveValue("an");
  await expect(page.getByLabel("Status")).toHaveValue("customer");
  await expect(page.getByTestId("table-row")).toHaveText(before);
});

test("saving shows a short saved message", async ({ page }) => {
  await page.goto("/organizations");
  await page.getByRole("button", { name: "Edit Saltmarsh Marine" }).click();
  const form = dialog(page, "Edit organization");
  await form.getByLabel("Notes").fill("Two harbours.");
  await form.getByRole("button", { name: "Save organization" }).click();
  await expect(form).toBeHidden();
  await expect(toast(page).filter({ hasText: "Organization saved" })).toBeVisible();
});
