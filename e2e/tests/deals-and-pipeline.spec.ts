import { expect, test, type Locator, type Page } from "@playwright/test";

function todayLocalISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

async function dragCardToTarget(page: Page, source: Locator, target: Locator, targetOffsetY = 90) {
  const srcBox = await source.boundingBox();
  const dstBox = await target.boundingBox();
  if (!srcBox || !dstBox) throw new Error("Missing bounding box for drag operation.");

  const startX = srcBox.x + srcBox.width / 2;
  const startY = srcBox.y + srcBox.height * 0.7;
  const endX = dstBox.x + dstBox.width / 2;
  const endY = dstBox.y + targetOffsetY;

  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX, startY + 12, { steps: 5 });
  await page.mouse.move(endX, endY, { steps: 20 });
  await page.waitForTimeout(150);
  const movePromise = page.waitForResponse(
    (res) =>
      res.url().includes("/api/deals/") &&
      res.url().endsWith("/move") &&
      res.request().method() === "POST"
  );
  await page.mouse.up();
  const moveRes = await movePromise;
  if (!moveRes.ok()) {
    throw new Error(`Expected move request to succeed, got ${moveRes.status()}`);
  }
}

test("Deals creation at top of column, Pipeline drag-and-drop, column +, reload persistence, and system activity", async ({
  page,
}) => {
  await page.goto("/deals");

  // Create a deal from /deals
  await page.getByRole("button", { name: "Add deal" }).click();
  let dialog = page.getByRole("dialog");
  await dialog.getByLabel("Deal name *").fill("Summit Annual Rollout");
  await dialog.getByLabel("Organization *").selectOption({ label: "Northstar Manufacturing" });
  await dialog.getByLabel("Main contact *").selectOption({ label: "Elena Vance" });
  await dialog.getByLabel("Stage *").selectOption("New");
  await dialog.getByLabel("Value (USD) *").fill("40000");
  await dialog.getByLabel("Close date *").fill("2027-06-15");
  await dialog.getByRole("button", { name: "Create deal" }).click();
  await expect(page.getByRole("link", { name: "Summit Annual Rollout" })).toBeVisible();

  // Navigate to Pipeline and confirm top-of-column placement (position 0)
  await page.goto("/pipeline");
  const newCol = page.getByTestId("pipeline-column-New");
  await expect(newCol.locator(".pcard-title").first()).toHaveText("Summit Annual Rollout");

  const initialOpenVal = await page.getByTestId("pipeline-open-value").textContent();
  const initialExpVal = await page.getByTestId("pipeline-expected-revenue").textContent();

  // Drag Summit Annual Rollout from New -> Proposal
  const summitCard = page.locator(".pcard", { hasText: "Summit Annual Rollout" });
  const proposalCol = page.getByTestId("pipeline-column-Proposal");
  await dragCardToTarget(page, summitCard, proposalCol, 140);

  await expect(proposalCol.locator(".pcard", { hasText: "Summit Annual Rollout" })).toContainText(
    "50%"
  );
  // Open pipeline remains same value, Expected revenue increases (+40% of $40,000 = +$16,000)
  await expect(page.getByTestId("pipeline-open-value")).toHaveText(initialOpenVal!);
  await expect(page.getByTestId("pipeline-expected-revenue")).not.toHaveText(initialExpVal!);

  // Reload to confirm persistence
  await page.reload();
  await expect(
    page.getByTestId("pipeline-column-Proposal").locator(".pcard", {
      hasText: "Summit Annual Rollout",
    })
  ).toBeVisible();

  // Drag Summit Annual Rollout from Proposal -> Won
  const summitInProposal = page
    .getByTestId("pipeline-column-Proposal")
    .locator(".pcard", { hasText: "Summit Annual Rollout" });
  const wonCol = page.getByTestId("pipeline-column-Won");
  await dragCardToTarget(page, summitInProposal, wonCol, 140);

  await expect(wonCol.locator(".pcard", { hasText: "Summit Annual Rollout" })).toContainText("100%");
  await expect(page.getByTestId("pipeline-open-value")).not.toHaveText(initialOpenVal!);

  // Reorder cards vertically inside New column and reload to confirm order persisted
  const firstNewTitle = await newCol.locator(".pcard-title").nth(0).textContent();
  const secondNewCard = newCol.locator(".pcard").nth(1);
  const firstNewCard = newCol.locator(".pcard").nth(0);
  await dragCardToTarget(page, secondNewCard, firstNewCard, 8);
  await page.reload();
  await expect(page.getByTestId("pipeline-column-New").locator(".pcard-title").nth(1)).toHaveText(
    firstNewTitle!
  );

  // Quick add via column + button in Qualified
  await page.getByRole("button", { name: "Add deal to Qualified" }).click();
  dialog = page.getByRole("dialog");
  await dialog.getByLabel("Deal name *").fill("Quick Column Deal");
  await dialog.getByLabel("Organization *").selectOption({ label: "Harborline Logistics" });
  await dialog.getByLabel("Main contact *").selectOption({ label: "Hannah Abbott" });
  await dialog.getByLabel("Value (USD) *").fill("25000");
  await dialog.getByRole("button", { name: "Create deal" }).click();
  await expect(
    page.getByTestId("pipeline-column-Qualified").locator(".pcard", {
      hasText: "Quick Column Deal",
    })
  ).toBeVisible();

  // Open Summit Annual Rollout detail: confirm auto close_date=today and read-only stage_change entries
  await page
    .getByTestId("pipeline-column-Won")
    .getByRole("link", { name: "Summit Annual Rollout" })
    .click();
  await expect(page.getByText(todayLocalISO(), { exact: true })).toBeVisible();
  await expect(page.getByText("Moved from Proposal to Won")).toBeVisible();
  await expect(page.getByText("Moved from New to Proposal")).toBeVisible();
  // Read-only system items do not render Edit or Delete buttons inside timeline
  await expect(page.locator(".timeline-item.system").getByRole("button", { name: "Edit" })).toHaveCount(0);
  await expect(page.locator(".timeline-item.system").getByRole("button", { name: "Delete" })).toHaveCount(0);
});
