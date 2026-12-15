import { test, expect, getJson, serverToday, addDays, idOf, drag, card, column } from "./fixtures";
import type { APIRequestContext } from "@playwright/test";

type Entry = { id: number; contact_id: number | null; deal_id: number | null; description: string; auto: boolean };
type Dashboard = {
  open_pipeline: { value: number; count: number };
  expected_revenue: number;
  won_this_month: number;
  overdue_count: number;
  revenue_12_months: number;
  won_count: number;
  lost_count: number;
  win_rate: number;
  band: { stage: string; value: number; count: number }[];
  funnel: { stage: string; value: number; count: number }[];
  follow_ups: { overdue: Entry[]; due_soon: Entry[] };
  recent: Entry[];
};

const dollars = (n: number) => `$${n.toLocaleString("en-US")}`;

function dashboard(api: APIRequestContext) {
  return getJson<Dashboard>(api, "/api/dashboard");
}

test("the header shows today's date", async ({ page, api }) => {
  const today = await serverToday(api);
  const [y, m, d] = today.split("-").map(Number);
  const long = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(y!, m! - 1, d!));
  await page.goto("/");
  await expect(page.getByTestId("today")).toHaveText(long);
});

test("every figure matches the API for the seeded data", async ({ page, api }) => {
  const data = await dashboard(api);
  await page.goto("/");
  await expect(page.getByTestId("figure-open-pipeline")).toHaveText(dollars(data.open_pipeline.value));
  await expect(page.getByTestId("figure-open-count")).toHaveText(`${data.open_pipeline.count} open deals`);
  await expect(page.getByTestId("figure-expected")).toHaveText(dollars(data.expected_revenue));
  await expect(page.getByTestId("figure-won-month")).toHaveText(dollars(data.won_this_month));
  await expect(page.getByTestId("figure-overdue")).toHaveText(String(data.overdue_count));
  await expect(page.getByTestId("figure-revenue-12")).toHaveText(dollars(data.revenue_12_months));
  await expect(page.getByTestId("figure-won-count")).toHaveText(String(data.won_count));
  await expect(page.getByTestId("figure-lost-count")).toHaveText(String(data.lost_count));
  await expect(page.getByTestId("figure-win-rate")).toHaveText(`${data.win_rate}%`);
  for (const part of data.band.filter((b) => b.value > 0)) {
    await expect(page.getByTestId(`band-${part.stage}`)).toContainText(dollars(part.value));
    await expect(page.getByTestId(`band-${part.stage}`)).toContainText(`${part.count} deals`);
  }
  for (const step of data.funnel) {
    await expect(page.getByTestId(`funnel-${step.stage}`)).toContainText(`${step.count} deals`);
  }
  await expect(page.getByTestId("follow-up")).toHaveCount(
    data.follow_ups.overdue.length + data.follow_ups.due_soon.length,
  );
  await expect(page.getByTestId("recent-entry")).toHaveCount(10);
  // The open pipeline matches the Deals table's open deals.
  const open = (await getJson<{ stage: string; value: number }[]>(api, "/api/deals?state=open")).reduce(
    (s, d) => s + d.value,
    0,
  );
  expect(open).toBe(data.open_pipeline.value);
});

test("marking a follow-up done removes it", async ({ page }) => {
  await page.goto("/");
  const followUps = page.getByTestId("follow-up");
  const before = await followUps.count();
  await page.getByRole("checkbox", { name: "Mark done: Chase the signed order form" }).click();
  await expect(followUps).toHaveCount(before - 1);
  await expect(page.getByText("Chase the signed order form")).toHaveCount(0);
});

test("a new follow-up due tomorrow appears", async ({ page, api }) => {
  const tomorrow = addDays(await serverToday(api), 1);
  const contact = await idOf(api, "contacts", "Zoe Adams");
  const logged = await api.post("/api/activities", {
    data: { contact_id: contact, kind: "call", description: "Ring about the office move", follow_up_date: tomorrow },
  });
  expect(logged.status()).toBe(201);
  await page.goto("/");
  const entry = page.getByTestId("follow-up").filter({ hasText: "Ring about the office move" });
  await expect(entry).toContainText("Zoe Adams");
});

test("when every follow-up is done, the list says so", async ({ page, api }) => {
  const data = await dashboard(api);
  for (const entry of [...data.follow_ups.overdue, ...data.follow_ups.due_soon]) {
    await api.patch(`/api/activities/${entry.id}/done`, { data: { done: true } });
  }
  await page.goto("/");
  await expect(page.getByTestId("follow-ups-empty")).toHaveText("Nothing due in the next 7 days");
  await expect(page.getByTestId("figure-overdue")).toHaveText("0");
});

test("winning a deal updates revenue won and the funnel", async ({ page, api }) => {
  const before = await dashboard(api);
  await page.goto("/pipeline");
  await drag(page, card(page, "Fleet tracking"), column(page, "won").locator(".column-body"));
  await expect.poll(async () => (await dashboard(api)).won_count).toBe(before.won_count + 1);
  await page.getByRole("navigation", { name: "Sections" }).getByRole("link", { name: "Dashboard" }).click();
  await expect(page.getByTestId("figure-won-month")).toHaveText(dollars(before.won_this_month + 13500));
  await expect(page.getByTestId("funnel-won")).toContainText(`${before.won_count + 1} deals`);
  await expect(page.getByTestId("figure-open-pipeline")).toHaveText(dollars(before.open_pipeline.value - 13500));
});

test("the open pipeline figure and the band open the board", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("hero-open-pipeline").click();
  await expect(page.getByRole("heading", { level: 1, name: "Pipeline" })).toBeVisible();
  await page.goBack();
  await page.getByTestId("pipeline-band").click();
  await expect(page.getByRole("heading", { level: 1, name: "Pipeline" })).toBeVisible();
});

test("a funnel stage opens the Deals table filtered to it", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("funnel-proposal").click();
  await expect(page).toHaveURL(/\/deals\?stage=proposal/);
  await expect(page.getByTestId("row-count")).toHaveText("5 deals");
  await page.goBack();
  await page.getByTestId("funnel-won").click();
  await expect(page.getByTestId("row-count")).toHaveText("12 deals");
});

test("a follow-up opens its deal or contact, and a recent entry opens its record", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("follow-up").filter({ hasText: "Chase the signed order form" }).getByRole("button").click();
  await expect(page.getByRole("heading", { level: 1, name: "Warehouse sensors" })).toBeVisible();
  await page.goBack();
  await page
    .getByTestId("follow-up")
    .filter({ hasText: "Call back about onboarding dates" })
    .getByRole("button")
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "Aisha Karim" })).toBeVisible();
  await page.goBack();
  const first = page.getByTestId("recent-entry").first();
  const about = await first.locator(".act-about").textContent();
  await first.click();
  await expect(page.getByRole("heading", { level: 1, name: about! })).toBeVisible();
});

test("the app's own entries look different in recent activity", async ({ page }) => {
  await page.goto("/");
  const auto = page.locator('[data-testid="recent-entry"][data-entry="auto"]');
  await expect(auto.first()).toBeVisible();
  await expect(auto.first().locator(".act-text")).toHaveCSS("font-style", "italic");
  await expect(
    page.locator('[data-testid="recent-entry"][data-entry="logged"]').first().locator(".act-text"),
  ).toHaveCSS("font-style", "normal");
});
