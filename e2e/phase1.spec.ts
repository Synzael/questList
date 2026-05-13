/**
 * Phase 1 E2E tests.
 *
 * These tests run against a fully booted dev server. They require a real
 * Clerk test account (CLERK_E2E_EMAIL / CLERK_E2E_PASSWORD env vars) and a
 * seeded database. Without those env vars the tests are skipped rather than
 * failing loudly in CI.
 */
import { expect, test } from "@playwright/test";

const E2E_EMAIL = process.env.CLERK_E2E_EMAIL;
const E2E_PASSWORD = process.env.CLERK_E2E_PASSWORD;

test.describe("Phase 1 — Core Task Engine", () => {
  test.beforeEach(async ({ page }) => {
    if (!E2E_EMAIL || !E2E_PASSWORD) {
      test.skip();
      return;
    }

    // Sign in via Clerk hosted pages
    await page.goto("/sign-in");
    await page.getByLabel("Email address").fill(E2E_EMAIL);
    await page.getByRole("button", { name: /continue/i }).click();
    await page.getByLabel("Password").fill(E2E_PASSWORD);
    await page.getByRole("button", { name: /continue/i }).click();
    await page.waitForURL("**/dashboard");
  });

  test("dashboard loads with three task columns", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page.getByText("Habits")).toBeVisible();
    await expect(page.getByText("Dailies")).toBeVisible();
    await expect(page.getByText("To-Dos")).toBeVisible();
  });

  test("can add an example habit and see it on the board", async ({ page }) => {
    await page.goto("/dashboard");

    // Click "Try an example" in the Habits column empty state
    const habitsColumn = page.getByRole("region", { name: /task board/i }).getByText("Habits").locator("../..");
    const exampleBtn = habitsColumn.getByRole("button", { name: /try an example/i }).first();
    await exampleBtn.click();

    await expect(page.getByText("Morning exercise")).toBeVisible({ timeout: 5000 });
  });

  test("can create a daily task via the editor modal", async ({ page }) => {
    await page.goto("/dashboard");

    // Open the editor for the Dailies column
    const addDailyBtn = page.getByRole("button", { name: /add daily/i });
    await addDailyBtn.click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    await dialog.getByLabel("Title").fill("E2E Test Daily");
    await dialog.getByRole("button", { name: /add task/i }).click();

    await expect(dialog).not.toBeVisible({ timeout: 5000 });
    await expect(page.getByText("E2E Test Daily")).toBeVisible();
  });

  test("completing a daily shows streak badge", async ({ page }) => {
    await page.goto("/dashboard");

    // Ensure there is a test daily (seed if missing)
    const addDailyBtn = page.getByRole("button", { name: /add daily/i });
    await addDailyBtn.click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Title").fill("Streak Test Daily");
    await dialog.getByRole("button", { name: /add task/i }).click();
    await expect(dialog).not.toBeVisible({ timeout: 5000 });

    // Complete it
    const dailyCard = page.getByText("Streak Test Daily").locator("../..");
    await dailyCard.getByRole("button", { name: /complete streak test daily/i }).click();

    // "Done for today!" should appear
    await expect(dailyCard.getByText(/done for today/i)).toBeVisible({ timeout: 5000 });
  });

  test("completing a to-do removes it from the board", async ({ page }) => {
    await page.goto("/dashboard");

    const addTodoBtn = page.getByRole("button", { name: /add to-do/i });
    await addTodoBtn.click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Title").fill("E2E Test Todo");

    // Set type to To-Do just in case
    await dialog.getByLabel("Type").selectOption("todo");
    await dialog.getByRole("button", { name: /add task/i }).click();
    await expect(dialog).not.toBeVisible({ timeout: 5000 });

    const todoCard = page.getByText("E2E Test Todo").locator("../..");
    // Checkbox is the completion button
    await todoCard.getByRole("button", { name: /complete e2e test todo/i }).click();

    await expect(page.getByText("E2E Test Todo")).not.toBeVisible({ timeout: 5000 });
  });

  test("search filter narrows visible tasks", async ({ page }) => {
    await page.goto("/dashboard");

    // Create two dailies with distinct names
    for (const name of ["Alpha Task", "Beta Task"]) {
      const btn = page.getByRole("button", { name: /add daily/i });
      await btn.click();
      const dialog = page.getByRole("dialog");
      await dialog.getByLabel("Title").fill(name);
      await dialog.getByRole("button", { name: /add task/i }).click();
      await expect(dialog).not.toBeVisible({ timeout: 5000 });
    }

    // Search for Alpha
    await page.getByLabel("Search tasks").fill("Alpha");
    await expect(page.getByText("Alpha Task")).toBeVisible();
    await expect(page.getByText("Beta Task")).not.toBeVisible();

    // Clear search
    await page.getByLabel("Search tasks").clear();
    await expect(page.getByText("Beta Task")).toBeVisible();
  });
});
