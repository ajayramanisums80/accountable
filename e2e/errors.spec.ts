import { test, expect, dialog, toast } from "./fixtures";

test("with the server unreachable, the message shows and nothing claims to have saved", async ({
  page,
  expectFailedRequest,
}) => {
  expectFailedRequest(/\/api\//, "blocked");
  await page.route("**/api/**", (route) => route.abort());
  await page.goto("/organizations");
  const banner = page.getByRole("alert").filter({ hasText: "Accountable's server isn't running" });
  await expect(banner).toHaveText("Accountable's server isn't running. Start it with npm run dev, then refresh.");

  await page.getByRole("button", { name: "New organization" }).click();
  const form = dialog(page, "New organization");
  await form.getByLabel("Name").fill("Offline Co");
  await form.getByRole("button", { name: "Save organization" }).click();
  await expect(
    form.getByText("Accountable's server isn't running. Start it with npm run dev, then refresh."),
  ).toBeVisible();
  await expect(form).toBeVisible();
  await expect(toast(page).filter({ hasText: "saved" })).toHaveCount(0);
});

test("the message goes once the server answers again", async ({ page, expectFailedRequest }) => {
  expectFailedRequest(/\/api\//, "blocked");
  await page.route("**/api/**", (route) => route.abort());
  await page.goto("/contacts");
  await expect(page.getByRole("alert").filter({ hasText: "Accountable's server isn't running" })).toBeVisible();
  await page.unroute("**/api/**");
  await page.reload();
  await expect(page.getByTestId("row-count")).toHaveText("40 contacts");
  await expect(page.getByText("Accountable's server isn't running", { exact: false })).toHaveCount(0);
});

test("empty states show after a search that matches nothing, and clearing brings rows back", async ({ page }) => {
  for (const [path, noun] of [
    ["/organizations", "organizations"],
    ["/contacts", "contacts"],
    ["/deals", "deals"],
  ] as const) {
    await page.goto(path);
    await page.getByRole("searchbox", { name: `Search ${noun}` }).fill("zzzz nothing");
    await expect(page.getByTestId("table-empty")).toContainText(`No ${noun} match your search.`);
    await page.getByRole("button", { name: "Clear search" }).click();
    await expect(page.getByTestId("table-row").first()).toBeVisible();
  }
});
