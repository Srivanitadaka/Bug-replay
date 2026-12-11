import { expect, test } from "@playwright/test";

test("the dev server shows the shop cart fixture", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Shop cart demo" })).toBeVisible();
  await expect(page.getByText("Cart is empty", { exact: true })).toBeVisible();
});

test("add both products, edit a quantity, and remove a line", async ({ page }) => {
  await page.goto("/");
  const count = page.locator("#cart-count");
  const total = page.locator("#cart-total");
  await expect(count).toHaveText("0");
  await expect(total).toHaveText("$0.00");

  await page.getByRole("button", { name: "Add Notebook" }).click();
  await page.getByRole("button", { name: "Add Pen" }).click();
  const notebook = page.getByLabel("Notebook Quantity");
  const pen = page.getByLabel("Pen Quantity");
  await expect(notebook).toHaveValue("1");
  await expect(pen).toHaveValue("1");
  await expect(pen).toHaveAttribute("data-replay-safe", "");
  await expect(count).toHaveText("2");
  await expect(total).toHaveText("$12.50");

  await pen.fill("3");
  await pen.press("Tab");
  await expect(pen).toHaveValue("3");
  await expect(page.locator("#amount-pen")).toHaveText("$7.50");
  await expect(page.locator("#amount-notebook")).toHaveText("$10.00");
  await expect(count).toHaveText("4");
  await expect(total).toHaveText("$17.50");

  await page.getByRole("button", { name: "Remove Notebook" }).click();
  await expect(notebook).toBeHidden();
  await expect(pen).toHaveValue("3");
  await expect(count).toHaveText("3");
  await expect(total).toHaveText("$7.50");
});

test("empty checkout shows a status without errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/");
  const status = page.locator("#checkout-status");
  await expect(status).toBeVisible();
  await expect(status).toBeEmpty();

  await page.getByRole("button", { name: "Add Pen" }).click();
  await page.getByRole("button", { name: "Remove Pen" }).click();
  const checkout = page.getByRole("button", { name: "Checkout" });
  await expect(checkout).toBeEnabled();
  await checkout.click();
  await expect(status).toHaveText("Cart is empty");
  await expect(page.locator("#cart-count")).toHaveText("0");
  await expect(page.locator("#cart-total")).toHaveText("$0.00");
  expect(errors).toEqual([]);
});
