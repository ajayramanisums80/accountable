import {
  test,
  expect,
  card,
  column,
  toast,
  dialog,
  drag,
  cardNames,
  getJson,
  idOf,
  serverToday,
  row,
} from "./fixtures";

type Deal = {
  id: number;
  name: string;
  stage: string;
  probability: number;
  close_date: string;
  main_contact_id: number | null;
};

async function dealNamed(api: import("@playwright/test").APIRequestContext, name: string): Promise<Deal> {
  return (await getJson<Deal[]>(api, "/api/deals")).find((d) => d.name === name)!;
}

test.beforeEach(async ({ page }) => {
  await page.goto("/pipeline");
  await expect(page.getByTestId("board")).toBeVisible();
});

test("clicking a card opens the deal", async ({ page }) => {
  await card(page, "Keycard system").click();
  await expect(page.getByRole("heading", { level: 1, name: "Keycard system" })).toBeVisible();
});

test("dragging a card to another column changes its stage and probability, and the Deals table shows both", async ({
  page,
  api,
}) => {
  await drag(page, card(page, "Dockside Wi-Fi"), column(page, "qualified").locator(".column-body"));
  await expect(column(page, "qualified").getByText("Dockside Wi-Fi")).toBeVisible();
  await expect.poll(async () => (await dealNamed(api, "Dockside Wi-Fi")).stage).toBe("qualified");
  await page.goto("/deals");
  const deal = row(page, "Dockside Wi-Fi");
  await expect(deal.getByTestId("stage-badge")).toHaveText("Qualified");
  await expect(deal).toContainText("25%");
});

test("dragging to Won sets today's close date and makes the contact a customer, and the figures change straight away", async ({
  page,
  api,
}) => {
  const today = await serverToday(api);
  await expect(page.getByTestId("board-count")).toHaveText("22");
  await drag(page, card(page, "Fleet tracking"), column(page, "won").locator(".column-body"));
  await expect(column(page, "won").getByTestId("column-count")).toHaveText("13");
  await expect(page.getByTestId("board-count")).toHaveText("21");
  await expect(page.getByTestId("board-value")).toHaveText("$529,500");
  await expect(column(page, "negotiation").getByTestId("column-count")).toHaveText("4");
  await expect(column(page, "negotiation").getByTestId("column-value")).toHaveText("$135,000");

  await expect.poll(async () => (await dealNamed(api, "Fleet tracking")).stage).toBe("won");
  const deal = await dealNamed(api, "Fleet tracking");
  expect([deal.probability, deal.close_date]).toEqual([100, today]);
  const contact = await getJson<{ status: string }>(api, `/api/contacts/${deal.main_contact_id}`);
  expect(contact.status).toBe("customer");
});

test("dragging within a column puts the card exactly there, and it stays after a reload", async ({ page }) => {
  const before = await cardNames(page, "new");
  expect(before.slice(0, 3)).toEqual(["Bluejay office fit-out", "Store POS rollout", "Smart locks pilot"]);
  await drag(page, card(page, "Bluejay office fit-out"), card(page, "Smart locks pilot"));
  const expected = ["Store POS rollout", "Smart locks pilot", "Bluejay office fit-out", ...before.slice(3)];
  await expect.poll(() => cardNames(page, "new")).toEqual(expected);
  await page.waitForLoadState("networkidle");
  await page.reload();
  await expect.poll(() => cardNames(page, "new")).toEqual(expected);
});

test("Add deal in a column starts at that stage, and the new deal goes on top", async ({ page }) => {
  await column(page, "proposal").getByRole("button", { name: "Add deal" }).click();
  const form = dialog(page, "New deal");
  await expect(form.getByLabel("Stage")).toHaveValue("proposal");
  await expect(form.getByLabel("Probability of close (%)")).toHaveValue("50");
  await form.getByLabel("Name").fill("Harbour cameras");
  await form.getByLabel("Organization").selectOption({ label: "Saltmarsh Marine" });
  await form.getByLabel("Main contact").selectOption({ label: "Marcus Bell" });
  await form.getByLabel("Value").fill("9,000");
  await form.getByLabel("Close date").fill("2027-04-01");
  await form.getByRole("button", { name: "Save deal" }).click();
  await expect(toast(page).filter({ hasText: "Deal saved" })).toBeVisible();
  await expect.poll(async () => (await cardNames(page, "proposal"))[0]).toBe("Harbour cameras");
  await expect(column(page, "proposal").getByTestId("column-count")).toHaveText("6");
});

test("late cards show Late", async ({ page }) => {
  await expect(card(page, "Warehouse sensors").getByTestId("late-badge")).toHaveText("Late 9 days");
  await expect(card(page, "Branch kiosks").getByTestId("late-badge")).toHaveCount(0);
});

test("a card can be moved with the keyboard", async ({ page, api }) => {
  const target = card(page, "Plotter lease");
  // dnd-kit announces each step to screen readers; wait for it before the next key.
  const live = page.locator("[role=status][aria-live]");
  await target.focus();
  await page.keyboard.press("Space");
  await expect(target).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("ArrowRight");
  await expect(live.filter({ hasText: "Over qualified." })).toHaveCount(1);
  await page.keyboard.press("Space");
  await expect.poll(async () => (await dealNamed(api, "Plotter lease")).stage).toBe("qualified");
  await expect(column(page, "qualified").getByText("Plotter lease")).toBeVisible();
});

test("a flagged deal can be dragged", async ({ page, api }) => {
  await api.delete(`/api/contacts/${await idOf(api, "contacts", "David Chen")}`);
  await page.reload();
  await expect(card(page, "Warehouse sensors").getByTestId("flag-badge")).toHaveText("Needs contact");
  await drag(page, card(page, "Warehouse sensors"), column(page, "negotiation").locator(".column-body"));
  await expect.poll(async () => (await dealNamed(api, "Warehouse sensors")).stage).toBe("negotiation");
});

test("when the move's save fails, the card goes back and a message says why", async ({ page, expectFailedRequest }) => {
  expectFailedRequest(/\/api\/deals\/\d+\/move/, "blocked");
  await page.route("**/api/deals/*/move", (route) => route.abort());
  await drag(page, card(page, "Dockside Wi-Fi"), column(page, "proposal").locator(".column-body"));
  await expect(toast(page).filter({ hasText: "Dockside Wi-Fi wasn't moved." })).toBeVisible();
  await expect(column(page, "new").getByText("Dockside Wi-Fi")).toBeVisible();
  await expect(column(page, "proposal").getByText("Dockside Wi-Fi")).toHaveCount(0);
  await expect(column(page, "new").getByTestId("column-count")).toHaveText("6");
});

test("reopening a won deal whose contact moved away clears the contact, flags the card and says so", async ({
  page,
  api,
}) => {
  const aisha = await getJson<{ id: number; name: string; email: string; status: string }>(
    api,
    `/api/contacts/${await idOf(api, "contacts", "Aisha Karim")}`,
  );
  await api.put(`/api/contacts/${aisha.id}`, {
    data: {
      name: aisha.name,
      email: aisha.email,
      status: aisha.status,
      confirm_move: true,
      organization_id: await idOf(api, "organizations", "Bluejay Software"),
    },
  });
  await page.reload();
  await drag(page, card(page, "Lobby displays"), column(page, "negotiation").locator(".column-body"));
  await expect(toast(page).filter({ hasText: "Lobby displays is open again" })).toBeVisible();
  await expect(card(page, "Lobby displays").getByTestId("flag-badge")).toHaveText("Needs contact");
});

test("Won and Lost show their full counts and the rest on request", async ({ page }) => {
  await expect(column(page, "won").getByTestId("column-count")).toHaveText("12");
  await expect(column(page, "won").getByTestId("deal-card")).toHaveCount(4);
  await expect(column(page, "won").getByTestId("column-more")).toHaveText("8 more");
  await expect(column(page, "lost").getByTestId("column-count")).toHaveText("6");
  await expect(column(page, "lost").getByTestId("column-more")).toHaveText("2 more");
  await column(page, "won").getByTestId("column-more").click();
  await expect(column(page, "won").getByTestId("deal-card")).toHaveCount(12);
});
