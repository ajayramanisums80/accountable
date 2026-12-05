import { expect, test } from "@playwright/test";

test.describe("Dark mode toggle and persistence", () => {
  test("defaults to light mode, toggles across sections, persists across reload, and toggles back", async ({
    page,
  }) => {
    const externalRequests: string[] = [];
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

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

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/", { waitUntil: "networkidle" });

    const toggleToDark = page.getByRole("button", { name: "Dark mode" });
    await expect(toggleToDark).toBeVisible();
    await expect(page.locator("html")).not.toHaveAttribute(
      "data-theme",
      "dark",
    );

    const lightStyles = await page.evaluate(() => ({
      bodyBg: getComputedStyle(document.body).backgroundColor,
      cardBg: getComputedStyle(document.querySelector(".bento-card")!)
        .backgroundColor,
    }));
    expect(lightStyles.bodyBg).toBe("rgb(240, 244, 245)");
    expect(lightStyles.cardBg).toBe("rgb(255, 255, 255)");

    await toggleToDark.click();

    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(
      page.getByRole("button", { name: "Light mode" }),
    ).toBeVisible();

    const darkStyles = await page.evaluate(() => ({
      bodyBg: getComputedStyle(document.body).backgroundColor,
      bodyInk: getComputedStyle(document.body).color,
      cardBg: getComputedStyle(document.querySelector(".bento-card")!)
        .backgroundColor,
      stored: localStorage.getItem("accountable-theme"),
    }));
    expect(darkStyles.bodyBg).toBe("rgb(11, 37, 46)");
    expect(darkStyles.cardBg).toBe("rgb(17, 50, 63)");
    expect(darkStyles.bodyInk).toBe("rgb(227, 236, 239)");
    expect(darkStyles.stored).toBe("dark");

    for (const route of ["/organizations", "/contacts", "/deals", "/pipeline"]) {
      await page.goto(route, { waitUntil: "networkidle" });
      await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
      await expect(
        page.getByRole("button", { name: "Light mode" }),
      ).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow, `Horizontal overflow on ${route} in dark mode`).toBe(
        false,
      );
    }

    // Verify modal follows dark mode
    await page.goto("/organizations", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Add organization" }).click();
    const modal = page.getByRole("dialog");
    await expect(modal).toBeVisible();
    const modalCardBg = await modal
      .locator(".modal-card")
      .evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(modalCardBg).toBe("rgb(17, 50, 63)");
    await page.keyboard.press("Escape");

    // Verify dark mode is remembered across full reload
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(
      page.getByRole("button", { name: "Light mode" }),
    ).toBeVisible();

    // Switch back to light mode and verify reload persistence
    await page.getByRole("button", { name: "Light mode" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expect(
      page.getByRole("button", { name: "Dark mode" }),
    ).toBeVisible();

    await page.reload({ waitUntil: "networkidle" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expect(
      page.getByRole("button", { name: "Dark mode" }),
    ).toBeVisible();

    expect(externalRequests).toEqual([]);
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
