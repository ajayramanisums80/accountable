import { test, expect, row, toast, dialog, idOf, getJson } from "./fixtures";
import type { Page } from "@playwright/test";

async function addContact(page: Page, name: string, email: string, status?: string) {
  await page.getByRole("button", { name: "New contact" }).click();
  const form = dialog(page, "New contact");
  await form.getByLabel("Name").fill(name);
  await form.getByLabel("Email").fill(email);
  await form.getByLabel("Organization").selectOption({ label: "Kestrel Analytics" });
  if (status) await form.getByLabel("Status").selectOption({ label: status });
  await form.getByRole("button", { name: "Save contact" }).click();
  await expect(form).toBeHidden();
  await expect(toast(page).filter({ hasText: "Contact saved" }).first()).toBeVisible();
}

test("add a lead, a qualified contact and a customer; a new contact starts as a lead", async ({ page }) => {
  await page.goto("/contacts");
  await page.getByRole("button", { name: "New contact" }).click();
  await expect(dialog(page, "New contact").getByLabel("Status")).toHaveValue("lead");
  await page.keyboard.press("Escape");

  await addContact(page, "Lena Park", "lena.park@kestrelanalytics.example");
  await addContact(page, "Mo Reyes", "mo.reyes@kestrelanalytics.example", "Qualified");
  await addContact(page, "Ivy Stone", "ivy.stone@kestrelanalytics.example", "Customer");
  await expect(page.getByTestId("row-count")).toHaveText("43 contacts");
  await expect(row(page, "Lena Park").getByTestId("status-badge")).toHaveText("Lead");
  await expect(row(page, "Mo Reyes").getByTestId("status-badge")).toHaveText("Qualified");
  await expect(row(page, "Ivy Stone").getByTestId("status-badge")).toHaveText("Customer");
});

test("a missing required field is refused", async ({ page }) => {
  await page.goto("/contacts");
  await page.getByRole("button", { name: "New contact" }).click();
  const form = dialog(page, "New contact");
  await form.getByRole("button", { name: "Save contact" }).click();
  await expect(form.getByText("Enter a name")).toBeVisible();
  await expect(form.getByText("Enter an email address")).toBeVisible();
  await expect(form.getByText("Pick an organization")).toBeVisible();
});

test("a duplicate email in another case is refused, with a link that works", async ({ page, expectFailedRequest }) => {
  expectFailedRequest(/\/api\/contacts$/, 409);
  await page.goto("/contacts");
  await page.getByRole("button", { name: "New contact" }).click();
  const form = dialog(page, "New contact");
  await form.getByLabel("Name").fill("A. Karim");
  await form.getByLabel("Email").fill("AISHA.KARIM@CopperleafHotels.example");
  await form.getByLabel("Organization").selectOption({ label: "Copperleaf Hotels" });
  await form.getByRole("button", { name: "Save contact" }).click();
  await expect(form.getByText("Aisha Karim already uses this email.")).toBeVisible();
  await form.getByRole("link", { name: "Open Aisha Karim" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Aisha Karim" })).toBeVisible();
});

test("filter by status", async ({ page, api }) => {
  const customers = (await getJson<{ status: string }[]>(api, "/api/contacts")).filter((c) => c.status === "customer");
  await page.goto("/contacts");
  await page.getByLabel("Status").selectOption("customer");
  await expect(page.getByTestId("row-count")).toHaveText(`${customers.length} contacts`);
  for (const badge of await page.getByTestId("status-badge").all()) await expect(badge).toHaveText("Customer");
  await expect(page).toHaveURL(/status=customer/);
});

test("edit and delete a contact, with what the delete does", async ({ page }) => {
  await page.goto("/contacts");
  await page.getByRole("button", { name: "Edit Ana Lima" }).click();
  const form = dialog(page, "Edit contact");
  await form.getByLabel("Job title").fill("Head of Maintenance");
  await form.getByRole("button", { name: "Save contact" }).click();
  await expect(row(page, "Ana Lima")).toContainText("Head of Maintenance");

  await page.getByRole("button", { name: "Delete Ana Lima" }).click();
  const confirm = dialog(page, "Delete contact");
  await expect(confirm.getByTestId("delete-impact")).toContainText("1 activity on their timeline will be deleted.");
  await confirm.getByRole("button", { name: "Delete contact" }).click();
  await expect(toast(page).filter({ hasText: "Contact deleted" })).toBeVisible();
  await expect(row(page, "Ana Lima")).toHaveCount(0);
});

test("deleting a contact who leads deals flags those deals", async ({ page }) => {
  await page.goto("/contacts");
  await page.getByRole("button", { name: "Delete David Chen" }).click();
  const confirm = dialog(page, "Delete contact");
  await expect(confirm.getByTestId("delete-impact")).toContainText(
    'cleared as main contact on 1 deal, which will show "Needs contact"',
  );
  await confirm.getByRole("button", { name: "Delete contact" }).click();
  await expect(row(page, "David Chen")).toHaveCount(0);
  await page.goto("/deals");
  await expect(row(page, "Warehouse sensors").getByTestId("flag-badge")).toHaveText("Needs contact");
});

test("the contact's page shows their organization and the deals they lead", async ({ page, api }) => {
  await page.goto(`/contacts/${await idOf(api, "contacts", "Aisha Karim")}`);
  await expect(page.getByTestId("contact-organization")).toHaveText("Copperleaf Hotels");
  await expect(page.getByTestId("contact-deals")).toContainText("Guest Wi-Fi");
  await expect(page.getByTestId("contact-deals")).toContainText("Lobby displays");
  await page.getByTestId("contact-organization").getByRole("link").click();
  await expect(page.getByRole("heading", { level: 1, name: "Copperleaf Hotels" })).toBeVisible();
});

test("moving organization warns about open deals; cancelling saves nothing, confirming flags them", async ({
  page,
  api,
  expectFailedRequest,
}) => {
  expectFailedRequest(/\/api\/contacts\/\d+$/, 409);
  const id = await idOf(api, "contacts", "Aisha Karim");
  await page.goto(`/contacts/${id}`);
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  const form = dialog(page, "Edit contact");
  await form.getByLabel("Organization").selectOption({ label: "Bluejay Software" });
  await form.getByRole("button", { name: "Save contact" }).click();

  const warning = dialog(page, "Move to another organization");
  await expect(warning).toContainText("Aisha Karim is the main contact on 1 open deal at Copperleaf Hotels.");
  await expect(warning.getByTestId("move-deals")).toContainText("Guest Wi-Fi");
  await warning.getByRole("button", { name: "Cancel" }).click();
  await expect(warning).toBeHidden();
  await expect(form).toBeVisible();
  expect((await getJson<{ organization_name: string }>(api, `/api/contacts/${id}`)).organization_name).toBe(
    "Copperleaf Hotels",
  );

  await form.getByRole("button", { name: "Save contact" }).click();
  await dialog(page, "Move to another organization").getByRole("button", { name: "Move and clear" }).click();
  await expect(form).toBeHidden();
  await expect(page.getByTestId("contact-organization")).toHaveText("Bluejay Software");

  await page.goto("/deals");
  await expect(row(page, "Guest Wi-Fi").getByTestId("flag-badge")).toHaveText("Needs contact");
  await page.goto("/deals?state=closed");
  // A won deal keeps them.
  await expect(row(page, "Lobby displays")).toContainText("Aisha Karim");
});

test("a contact left without an organization can't be saved until one is picked", async ({ page, api }) => {
  const org = await idOf(api, "organizations", "Orbital Coffee Roasters");
  await api.delete(`/api/organizations/${org}`);
  await page.goto("/contacts");
  await expect(row(page, "Kenji Sato").getByTestId("flag-badge")).toHaveText("Needs organization");
  await page.getByRole("button", { name: "Edit Kenji Sato" }).click();
  const form = dialog(page, "Edit contact");
  await form.getByRole("button", { name: "Save contact" }).click();
  await expect(form.getByText("Pick an organization")).toBeVisible();
  await form.getByLabel("Organization").selectOption({ label: "Kestrel Analytics" });
  await form.getByRole("button", { name: "Save contact" }).click();
  await expect(form).toBeHidden();
  await expect(row(page, "Kenji Sato").getByTestId("flag-badge")).toHaveCount(0);
});
