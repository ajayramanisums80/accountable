import { test as base, expect, type Page, type ConsoleMessage, type APIRequestContext } from "@playwright/test";

export const API = "http://127.0.0.1:8100";

type ExpectedFailure = { pattern: RegExp; status: number | "blocked"; seen: boolean };

type Fixtures = {
  // Declare a request the test makes fail on purpose, so its console error
  // doesn't fail the test. status "blocked" covers requests the test aborts.
  expectFailedRequest: (pattern: RegExp, status: number | "blocked") => void;
  api: APIRequestContext;
};

function isExcused(message: ConsoleMessage, expected: ExpectedFailure[]): boolean {
  const text = message.text();
  const url = message.location().url ?? "";
  for (const failure of expected) {
    if (!failure.pattern.test(url) && !failure.pattern.test(text)) continue;
    if (failure.status === "blocked" ? /net::ERR_/.test(text) : text.includes(`status of ${failure.status}`)) {
      failure.seen = true;
      return true;
    }
  }
  return false;
}

export const test = base.extend<Fixtures>({
  api: async ({ playwright }, use) => {
    const context = await playwright.request.newContext({ baseURL: API });
    await use(context);
    await context.dispose();
  },

  expectFailedRequest: [
    async ({ page, api }, use) => {
      // Start every test from fresh sample data.
      const reset = await api.post("/api/test/reset");
      expect(reset.ok(), "the reset route should answer").toBeTruthy();

      const expected: ExpectedFailure[] = [];
      const errors: string[] = [];
      page.on("console", (message) => {
        if (message.type() !== "error") return;
        if (isExcused(message, expected)) return;
        errors.push(`${message.text()} (${message.location().url})`);
      });
      page.on("pageerror", (error) => errors.push(`Page error: ${error.message}`));

      await use((pattern, status) => {
        expected.push({ pattern, status, seen: false });
      });

      expect(errors, "the browser console should have no errors").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

// The server's today, which the tests use instead of the test machine's date.
export async function serverToday(api: APIRequestContext): Promise<string> {
  const response = await api.get("/api/health");
  return (await response.json()).today as string;
}

export async function getJson<T>(api: APIRequestContext, path: string): Promise<T> {
  const response = await api.get(path);
  expect(response.ok(), `GET ${path}`).toBeTruthy();
  return (await response.json()) as T;
}

// A row of a data table, found by text in it.
export function row(page: Page, text: string | RegExp) {
  return page.getByTestId("table-row").filter({ hasText: text });
}

// A card on the pipeline board, found by the deal's name.
export function card(page: Page, name: string) {
  return page.getByTestId("deal-card").filter({ has: page.getByText(name, { exact: true }) });
}

export function column(page: Page, stage: string) {
  return page.getByTestId(`column-${stage}`);
}

export function toast(page: Page) {
  return page.getByTestId("toast");
}

// Dates as the app shows them, such as Dec 14, 2026.
export function showDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(
    new Date(y!, m! - 1, d!),
  );
}

export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y!, m! - 1, d! + days);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

type Named = { id: number; name: string };

// The id of a record found by name through the API.
export async function idOf(
  api: APIRequestContext,
  kind: "organizations" | "contacts" | "deals",
  name: string,
): Promise<number> {
  const records = await getJson<Named[]>(api, `/api/${kind}`);
  const found = records.find((r) => r.name === name);
  if (!found) throw new Error(`No ${kind} named ${name}`);
  return found.id;
}

export function dialog(page: Page, name: string | RegExp) {
  return page.getByRole("dialog", { name });
}

// Drag with the mouse in small steps, as dnd-kit needs to see movement.
export async function drag(
  page: Page,
  from: import("@playwright/test").Locator,
  to: import("@playwright/test").Locator,
) {
  await from.scrollIntoViewIfNeeded();
  const a = (await from.boundingBox())!;
  const b = (await to.boundingBox())!;
  const start = { x: a.x + a.width / 2, y: a.y + a.height / 2 };
  const end = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + 8, start.y + 8, { steps: 4 });
  await page.mouse.move(end.x, end.y, { steps: 20 });
  await page.mouse.move(end.x, end.y + 3, { steps: 3 });
  await page.mouse.up();
}

export async function cardNames(page: Page, stage: string): Promise<string[]> {
  return page.getByTestId(`column-${stage}`).getByTestId("deal-card").locator(".card-name").allTextContents();
}
