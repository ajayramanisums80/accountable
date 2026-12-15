import { test, expect, row, toast, dialog, idOf, getJson } from "./fixtures";

test("add, search, sort, edit and delete an organization", async ({ page }) => {
  await page.goto("/organizations");
  await page.getByRole("button", { name: "New organization" }).click();
  const form = dialog(page, "New organization");
  await form.getByLabel("Name").fill("Acme Robotics");
  await form.getByLabel("Website").fill("acmerobotics.example");
  // Industry suggests the industries already in use.
  const options = form.locator("datalist option");
  expect(await options.evaluateAll((els) => els.map((e) => (e as HTMLOptionElement).value))).toContain("Software");
  await form.getByLabel("Industry").fill("Robotics");
  await form.getByRole("button", { name: "Save organization" }).click();
  await expect(toast(page).filter({ hasText: "Organization saved" })).toBeVisible();
  await expect(page.getByTestId("row-count")).toHaveText("16 organizations");

  await page.getByRole("searchbox", { name: "Search organizations" }).fill("robot");
  await expect(page.getByTestId("table-row")).toHaveCount(1);
  await expect(row(page, "Acme Robotics")).toContainText("Robotics");
  await page.getByRole("searchbox", { name: "Search organizations" }).fill("");

  await page.getByRole("button", { name: "Name" }).click();
  await expect(page.getByTestId("table-row").first()).toContainText("Tidewater Credit Union");
  await page.getByRole("button", { name: "Name" }).click();
  await expect(page.getByTestId("table-row").first()).toContainText("Acme Robotics");

  await page.getByRole("button", { name: "Edit Acme Robotics" }).click();
  const edit = dialog(page, "Edit organization");
  await expect(edit.getByLabel("Website")).toHaveValue("acmerobotics.example");
  await edit.getByLabel("Name").fill("Acme Robotics Ltd");
  await edit.getByRole("button", { name: "Save organization" }).click();
  await expect(row(page, "Acme Robotics Ltd")).toBeVisible();

  await page.getByRole("button", { name: "Delete Acme Robotics Ltd" }).click();
  const confirm = dialog(page, "Delete organization");
  await expect(confirm.getByTestId("delete-impact")).toContainText("It has no contacts or deals.");
  await confirm.getByRole("button", { name: "Delete organization" }).click();
  await expect(toast(page).filter({ hasText: "Organization deleted" })).toBeVisible();
  await expect(page.getByTestId("row-count")).toHaveText("15 organizations");
});

test("a bad website is refused with its message", async ({ page }) => {
  await page.goto("/organizations");
  await page.getByRole("button", { name: "New organization" }).click();
  const form = dialog(page, "New organization");
  await form.getByLabel("Name").fill("Nowhere");
  await form.getByLabel("Website").fill("not a site");
  await form.getByRole("button", { name: "Save organization" }).click();
  await expect(form.getByText("Enter a web address such as acme.com")).toBeVisible();
  await form.getByLabel("Website").fill("https://nowhere.example");
  await form.getByRole("button", { name: "Save organization" }).click();
  await expect(form).toBeHidden();
});

test("the website is a link that opens in a new tab", async ({ page }) => {
  await page.goto("/organizations");
  const link = row(page, "Copperleaf Hotels").getByRole("link", { name: "copperleafhotels.example" });
  await expect(link).toHaveAttribute("href", "https://copperleafhotels.example");
  await expect(link).toHaveAttribute("target", "_blank");
});

test("deleting says what happens, and its contacts and deals then need an organization", async ({ page }) => {
  await page.goto("/organizations");
  await page.getByRole("button", { name: "Delete Copperleaf Hotels" }).click();
  const confirm = dialog(page, "Delete organization");
  await expect(confirm.getByTestId("delete-impact")).toContainText(
    "Its 3 contacts and 4 deals are kept, with no organization.",
  );
  await confirm.getByRole("button", { name: "Delete organization" }).click();
  await expect(row(page, "Copperleaf Hotels")).toHaveCount(0);

  await page.goto("/contacts");
  await expect(row(page, "Aisha Karim").getByTestId("flag-badge")).toHaveText("Needs organization");
  await page.goto("/deals?state=all");
  await expect(row(page, "Keycard system").getByTestId("flag-badge")).toHaveText("Needs organization");
});

test("the record page shows its contacts, deals, one timeline and figures that match the API", async ({
  page,
  api,
}) => {
  const id = await idOf(api, "organizations", "Copperleaf Hotels");
  const data = await getJson<{ figures: Record<string, number> }>(api, `/api/organizations/${id}`);
  await page.goto(`/organizations/${id}`);
  await expect(page.getByTestId("figure-contacts")).toHaveText(String(data.figures.contact_count));
  await expect(page.getByTestId("figure-open-deals")).toHaveText(String(data.figures.open_deal_count));
  await expect(page.getByTestId("figure-open-pipeline")).toHaveText(
    `$${data.figures.open_pipeline!.toLocaleString("en-US")}`,
  );
  await expect(page.getByTestId("figure-revenue-won")).toHaveText(
    `$${data.figures.revenue_won!.toLocaleString("en-US")}`,
  );

  await expect(page.getByTestId("org-contacts").getByRole("link")).toHaveCount(3);
  await expect(page.getByTestId("org-deals").getByRole("link")).toHaveCount(4);
  // The timeline combines both, each entry naming its contact or deal.
  const abouts = await page.getByTestId("entry-about").allTextContents();
  expect(abouts.some((a) => a.includes("Keycard system"))).toBe(true);
  expect(abouts.some((a) => a.includes("Aisha Karim"))).toBe(true);

  await page
    .getByTestId("org-contacts")
    .getByRole("link", { name: /Aisha Karim/ })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "Aisha Karim" })).toBeVisible();
});

test("Add contact and Add deal on the record page start with the organization", async ({ page, api }) => {
  const id = await idOf(api, "organizations", "Copperleaf Hotels");
  await page.goto(`/organizations/${id}`);

  await page.getByRole("button", { name: "Add contact" }).click();
  const contactForm = dialog(page, "New contact");
  await expect(contactForm.getByLabel("Organization")).toHaveValue(String(id));
  await contactForm.getByLabel("Name").fill("Nora Quinn");
  await contactForm.getByLabel("Email").fill("nora.quinn@copperleafhotels.example");
  await contactForm.getByRole("button", { name: "Save contact" }).click();
  await expect(page.getByTestId("org-contacts")).toContainText("Nora Quinn");
  await expect(page.getByTestId("figure-contacts")).toHaveText("4");

  await page.getByRole("button", { name: "Add deal" }).click();
  const dealForm = dialog(page, "New deal");
  await expect(dealForm.getByLabel("Organization")).toHaveValue(String(id));
  await dealForm.getByLabel("Name").fill("Spa booking system");
  await dealForm.getByLabel("Main contact").selectOption({ label: "Nora Quinn" });
  await dealForm.getByLabel("Value").fill("15,000");
  await dealForm.getByLabel("Close date").fill("2027-06-30");
  await dealForm.getByRole("button", { name: "Save deal" }).click();
  await expect(page.getByTestId("org-deals")).toContainText("Spa booking system");
  await expect(page.getByTestId("figure-open-deals")).toHaveText("3");
});
