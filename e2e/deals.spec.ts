import { test, expect, row, toast, dialog, idOf, getJson, serverToday, showDate } from "./fixtures";

type Deal = {
  id: number;
  name: string;
  stage: string;
  probability: number;
  close_date: string;
  main_contact_id: number;
};
type Contact = { id: number; name: string; status: string; organization_id: number };

test("add, search, sort, edit and delete a deal", async ({ page }) => {
  await page.goto("/deals");
  await page.getByRole("button", { name: "New deal" }).click();
  const form = dialog(page, "New deal");
  await form.getByLabel("Name").fill("Analytics training");
  await form.getByLabel("Organization").selectOption({ label: "Kestrel Analytics" });
  await form.getByLabel("Main contact").selectOption({ label: "Ethan Brooks" });
  await form.getByLabel("Value").fill("$12,500");
  await form.getByLabel("Close date").fill("2027-05-01");
  await form.getByRole("button", { name: "Save deal" }).click();
  await expect(toast(page).filter({ hasText: "Deal saved" })).toBeVisible();
  const added = row(page, "Analytics training");
  await expect(added).toContainText("$12,500");
  await expect(added).toContainText("10%");
  await expect(added).toContainText("$1,250");
  await expect(added.getByTestId("stage-badge")).toHaveText("New");

  await page.getByRole("searchbox", { name: "Search deals" }).fill("analytics");
  await expect(page.getByTestId("table-row")).toHaveCount(2); // the new deal, and Kestrel Analytics' open deal
  await page.getByRole("searchbox", { name: "Search deals" }).fill("");

  await page.getByRole("button", { name: "Value" }).click();
  await expect(page.getByTestId("table-row").first()).toContainText("Plotter lease");
  await page.getByRole("button", { name: "Value" }).click();
  await expect(page.getByTestId("table-row").first()).toContainText("Data platform licence");

  await page.getByRole("button", { name: "Edit Analytics training" }).click();
  const edit = dialog(page, "Edit deal");
  await expect(edit.getByLabel("Value")).toHaveValue("12,500");
  await edit.getByLabel("Value").fill("14000");
  await edit.getByRole("button", { name: "Save deal" }).click();
  await expect(row(page, "Analytics training")).toContainText("$14,000");

  await page.getByRole("button", { name: "Delete Analytics training" }).click();
  await dialog(page, "Delete deal").getByRole("button", { name: "Delete deal" }).click();
  await expect(row(page, "Analytics training")).toHaveCount(0);
});

test("the contact list follows the organization", async ({ page }) => {
  await page.goto("/deals");
  await page.getByRole("button", { name: "New deal" }).click();
  const form = dialog(page, "New deal");
  await form.getByLabel("Organization").selectOption({ label: "Copperleaf Hotels" });
  await expect(form.getByLabel("Main contact").locator("option")).toHaveText([
    "Choose a main contact",
    "Aisha Karim",
    "Chloe Dubois",
    "James O'Neill",
  ]);
  await form.getByLabel("Main contact").selectOption({ label: "Aisha Karim" });
  await form.getByLabel("Organization").selectOption({ label: "Orbital Coffee Roasters" });
  await expect(form.getByLabel("Main contact")).toHaveValue("");
  await expect(form.getByLabel("Main contact").locator("option")).toHaveText([
    "Choose a main contact",
    "Kenji Sato",
    "Laura Whitfield",
  ]);
});

test("the stage filter, and the open, closed and all switch with Open first", async ({ page }) => {
  await page.goto("/deals");
  const open = page.getByRole("button", { name: "Open", exact: true });
  await expect(open).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("row-count")).toHaveText("22 deals");
  await page.getByRole("button", { name: "Closed", exact: true }).click();
  await expect(page.getByTestId("row-count")).toHaveText("18 deals");
  await page.getByRole("button", { name: "All", exact: true }).click();
  await expect(page.getByTestId("row-count")).toHaveText("40 deals");
  await page.getByLabel("Stage").selectOption("negotiation");
  await expect(page.getByTestId("row-count")).toHaveText("5 deals");
  for (const badge of await page.getByTestId("stage-badge").all()) await expect(badge).toHaveText("Negotiation");
});

test("changing the stage in the form sets probability and close date, and Won makes the contact a customer", async ({
  page,
  api,
}) => {
  const today = await serverToday(api);
  await page.goto("/deals");
  await page.getByRole("button", { name: "Edit Site tablets" }).click();
  const form = dialog(page, "Edit deal");
  await form.getByLabel("Stage").selectOption("proposal");
  await expect(form.getByLabel("Probability of close (%)")).toHaveValue("50");
  await form.getByLabel("Stage").selectOption("won");
  await expect(form.getByLabel("Probability of close (%)")).toHaveValue("100");
  await expect(form.getByLabel("Close date")).toHaveValue(today);
  await form.getByRole("button", { name: "Save deal" }).click();
  await expect(form).toBeHidden();

  const deal = (await getJson<Deal[]>(api, "/api/deals")).find((d) => d.name === "Site tablets")!;
  expect([deal.stage, deal.probability, deal.close_date]).toEqual(["won", 100, today]);
  const ben = await getJson<Contact>(api, `/api/contacts/${deal.main_contact_id}`);
  expect(ben.status).toBe("customer");
  await page.goto("/deals?state=closed");
  await expect(row(page, "Site tablets")).toContainText(showDate(today));
});

test("a typed probability wins", async ({ page }) => {
  await page.goto("/deals");
  await page.getByRole("button", { name: "Edit Smart locks pilot" }).click();
  const form = dialog(page, "Edit deal");
  await form.getByLabel("Stage").selectOption("qualified");
  await form.getByLabel("Probability of close (%)").fill("40");
  await form.getByRole("button", { name: "Save deal" }).click();
  await expect(row(page, "Smart locks pilot")).toContainText("40%");
  await expect(row(page, "Smart locks pilot").getByTestId("stage-badge")).toHaveText("Qualified");
});

test("setting a won deal back to Negotiation after its contact moved asks for a new contact", async ({ page, api }) => {
  const aisha = await getJson<Contact & { email: string }>(
    api,
    `/api/contacts/${await idOf(api, "contacts", "Aisha Karim")}`,
  );
  const bluejay = await idOf(api, "organizations", "Bluejay Software");
  const moved = await api.put(`/api/contacts/${aisha.id}`, {
    data: { name: aisha.name, email: aisha.email, organization_id: bluejay, status: aisha.status, confirm_move: true },
  });
  expect(moved.ok()).toBeTruthy();

  await page.goto("/deals?state=closed");
  await page.getByRole("button", { name: "Edit Lobby displays" }).click();
  const form = dialog(page, "Edit deal");
  await expect(form.getByLabel("Main contact")).toHaveValue(String(aisha.id));
  await form.getByLabel("Stage").selectOption("negotiation");
  await expect(form.getByTestId("contact-cleared")).toContainText("Aisha Karim no longer works at Copperleaf Hotels");
  await expect(form.getByLabel("Main contact")).toHaveValue("");
  await form.getByRole("button", { name: "Save deal" }).click();
  await expect(form.getByText("Pick a main contact", { exact: true })).toBeVisible();
  await form.getByLabel("Main contact").selectOption({ label: "James O'Neill" });
  await form.getByRole("button", { name: "Save deal" }).click();
  await expect(form).toBeHidden();
  await page.goto("/deals");
  await expect(row(page, "Lobby displays")).toContainText("James O'Neill");
});

test("a late deal shows its close date in Raspberry with Late", async ({ page }) => {
  await page.goto("/deals");
  const late = row(page, "Warehouse sensors");
  await expect(late.getByTestId("late-badge")).toHaveText("Late");
  await expect(late.locator(".late-date")).toHaveCSS("color", "rgb(190, 30, 71)");
  await expect(row(page, "Branch kiosks").getByTestId("late-badge")).toHaveCount(0);
});

test("a deal whose contact was deleted shows Needs contact and can't be saved until one is picked", async ({
  page,
  api,
}) => {
  await api.delete(`/api/contacts/${await idOf(api, "contacts", "David Chen")}`);
  await page.goto("/deals");
  await expect(row(page, "Warehouse sensors").getByTestId("flag-badge")).toHaveText("Needs contact");
  await page.getByRole("button", { name: "Edit Warehouse sensors" }).click();
  const form = dialog(page, "Edit deal");
  await form.getByRole("button", { name: "Save deal" }).click();
  await expect(form.getByText("Pick a main contact", { exact: true })).toBeVisible();
  await form.getByLabel("Main contact").selectOption({ label: "Megan Walsh" });
  await form.getByRole("button", { name: "Save deal" }).click();
  await expect(form).toBeHidden();
  await expect(row(page, "Warehouse sensors").getByTestId("flag-badge")).toHaveCount(0);
  await expect(row(page, "Warehouse sensors")).toContainText("Megan Walsh");
});

test("the deal's page shows its details, links and timeline", async ({ page, api }) => {
  await page.goto(`/deals/${await idOf(api, "deals", "Warehouse sensors")}`);
  await expect(page.getByTestId("figure-value")).toHaveText("$38,500");
  await expect(page.getByTestId("figure-probability")).toHaveText("50%");
  await expect(page.getByTestId("figure-expected")).toHaveText("$19,250");
  await expect(page.getByTestId("deal-close-date").getByTestId("late-badge")).toBeVisible();
  await expect(page.getByTestId("timeline-entry").first()).toBeVisible();
  await page.getByTestId("deal-contact").getByRole("link", { name: "David Chen" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "David Chen" })).toBeVisible();
});
