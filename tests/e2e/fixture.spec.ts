import { expect, test } from "@playwright/test";

test("the dev server shows the shop cart fixture", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Shop cart demo" })).toBeVisible();
  await expect(page.getByText("Cart is empty", { exact: true })).toBeVisible();
});
