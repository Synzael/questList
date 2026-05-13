import { expect, test } from "@playwright/test";

test("renders the public home page", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle(/QuestList/);
  await expect(page.getByRole("heading", { name: "QuestList" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Start questing" }),
  ).toBeVisible();
});
