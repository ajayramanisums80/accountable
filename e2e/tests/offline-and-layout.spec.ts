import { expect, test } from "@playwright/test";

const ROUTES = [
  "/",
  "/organizations",
  "/organizations/1",
  "/contacts",
  "/contacts/1",
  "/deals",
  "/deals/1",
  "/pipeline",
];

const VIEWPORTS = [
  { width: 1280, height: 800 },
  { width: 1440, height: 900 },
];

test.describe("Offline bundling, zero runtime errors, and desktop layout parity", () => {
  for (const vp of VIEWPORTS) {
    test(`serves locally with zero errors and no horizontal scroll at ${vp.width}x${vp.height}`, async ({
      page,
    }) => {
      const externalRequests: string[] = [];
      const consoleErrors: string[] = [];
      const pageErrors: string[] = [];
      const serverErrors: string[] = [];

      page.on("request", (req) => {
        const url = req.url();
        if (
          !url.startsWith("http://127.0.0.1:") &&
          !url.startsWith("http://localhost:") &&
          !url.startsWith("data:") &&
          !url.startsWith("blob:")
        ) {
          externalRequests.push(url);
        }
      });
      page.on("console", (msg) => {
        if (msg.type() === "error") consoleErrors.push(msg.text());
      });
      page.on("pageerror", (err) => {
        pageErrors.push(err.message);
      });
      page.on("response", (res) => {
        if (res.status() >= 500) serverErrors.push(`${res.status()} ${res.url()}`);
      });

      await page.setViewportSize(vp);

      for (const route of ROUTES) {
        await page.goto(route, { waitUntil: "networkidle" });
        await expect(page.locator("h1").first()).toBeVisible();
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth
        );
        expect(overflow, `Horizontal overflow detected on ${route} at ${vp.width}px`).toBe(false);
      }

      // Inspect Dashboard symmetric scrollable panels & stage funnel including Won
      await page.goto("/", { waitUntil: "networkidle" });
      for (const stage of ["New", "Qualified", "Proposal", "Negotiation", "Won"]) {
        await expect(page.getByLabel("Sales stage funnel").getByText(stage, { exact: true })).toBeVisible();
      }

      const followUpsBox = await page.getByLabel("Open follow-ups").boundingBox();
      const recentBox = await page.getByLabel("Recent activity").boundingBox();
      expect(followUpsBox).not.toBeNull();
      expect(recentBox).not.toBeNull();
      expect(Math.abs(followUpsBox!.height - recentBox!.height)).toBeLessThanOrEqual(2);

      // Verify Pipeline renders all 6 columns cleanly side-by-side
      await page.goto("/pipeline", { waitUntil: "networkidle" });
      for (const stage of ["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"]) {
        await expect(page.getByTestId(`pipeline-column-${stage}`)).toBeVisible();
      }

      expect(externalRequests).toEqual([]);
      expect(consoleErrors).toEqual([]);
      expect(pageErrors).toEqual([]);
      expect(serverErrors).toEqual([]);
    });
  }
});
