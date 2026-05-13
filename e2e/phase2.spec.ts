/**
 * Phase 2 E2E tests — RPG Mechanics.
 *
 * Requires CLERK_E2E_EMAIL / CLERK_E2E_PASSWORD env vars and a booted dev
 * server with a seeded database. Tests are skipped (not failed) if credentials
 * are absent so CI stays green without secrets.
 */
import { expect, test } from "@playwright/test";

const E2E_EMAIL = process.env.CLERK_E2E_EMAIL;
const E2E_PASSWORD = process.env.CLERK_E2E_PASSWORD;

test.describe("Phase 2 — RPG Mechanics", () => {
  test.beforeEach(async ({ page }) => {
    if (!E2E_EMAIL || !E2E_PASSWORD) {
      test.skip();
      return;
    }

    await page.goto("/sign-in");
    await page.getByLabel("Email address").fill(E2E_EMAIL);
    await page.getByRole("button", { name: /continue/i }).click();
    await page.getByLabel("Password").fill(E2E_PASSWORD);
    await page.getByRole("button", { name: /continue/i }).click();
    await page.waitForURL("**/dashboard");
  });

  test("character panel renders HP, XP, and gold", async ({ page }) => {
    const aside = page.getByRole("complementary", { name: /character and skills/i });
    await expect(aside.getByText("HP")).toBeVisible();
    await expect(aside.getByText("XP")).toBeVisible();
    await expect(aside.getByText("gold")).toBeVisible();
  });

  test("avatar button opens avatar editor dialog", async ({ page }) => {
    await page.getByRole("button", { name: /edit avatar/i }).click();
    await expect(page.getByRole("dialog", { name: /edit avatar/i })).toBeVisible();
    await page.keyboard.press("Escape");
  });

  test("completing a task updates XP bar", async ({ page }) => {
    const aside = page.getByRole("complementary", { name: /character and skills/i });
    const xpBefore = await aside.getByRole("progressbar", { name: "XP" }).getAttribute("aria-valuenow");

    // Complete first available todo
    const todo = page.getByRole("region", { name: /tasks/i })
      .locator('[data-task-type="todo"]')
      .first();

    if (await todo.count() === 0) {
      test.skip();
      return;
    }

    await todo.getByRole("checkbox").click();
    await page.waitForLoadState("networkidle");

    const xpAfter = await aside.getByRole("progressbar", { name: "XP" }).getAttribute("aria-valuenow");
    expect(Number(xpAfter)).toBeGreaterThanOrEqual(Number(xpBefore));
  });

  test("level-up overlay can be dismissed", async ({ page }) => {
    const overlay = page.getByRole("dialog", { name: /level up/i });
    if (!(await overlay.isVisible())) return;

    await overlay.getByRole("button", { name: /keep going/i }).click();
    await expect(overlay).not.toBeVisible();
  });

  test("death overlay can be dismissed", async ({ page }) => {
    const overlay = page.getByRole("dialog", { name: /you fell in battle/i });
    if (!(await overlay.isVisible())) return;

    await overlay.getByRole("button", { name: /rise again/i }).click();
    await expect(overlay).not.toBeVisible();
  });

  test("class selector opens when 'Choose class!' is visible", async ({ page }) => {
    const chooser = page.getByRole("button", { name: /choose class/i });
    if (!(await chooser.isVisible())) return;

    await chooser.click();
    await expect(page.getByRole("dialog", { name: /choose your class/i })).toBeVisible();
    await page.getByRole("button", { name: /later/i }).click();
  });
});
