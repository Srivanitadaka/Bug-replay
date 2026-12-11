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

test("bug switches default to fixed and change independently", async ({ page }) => {
  await page.goto("/");
  const switches = page.getByRole("group", { name: "Bug switches" }).getByRole("combobox");
  await expect(switches).toHaveCount(10);

  for (const mode of await switches.all()) {
    await expect(mode).toHaveValue("fixed");
    await mode.selectOption("buggy");
    await expect(mode).toHaveValue("buggy");
    await expect.poll(() => switches.evaluateAll(
      (controls) => controls.filter((control) => (control as HTMLSelectElement).value === "buggy").length,
    )).toBe(1);
    await mode.selectOption("fixed");
  }
});

test("reset clears the cart and preserves and locks bug modes for the session", async ({ page }) => {
  await page.goto("/");
  const first = page.getByLabel("B01", { exact: true });
  const last = page.getByLabel("B10", { exact: true });
  await first.selectOption("buggy");
  await last.selectOption("buggy");
  await page.getByRole("button", { name: "Add Notebook" }).click();
  await page.getByRole("button", { name: "Add Pen" }).click();
  await page.getByRole("button", { name: "Checkout" }).click();
  await expect(page.locator("#checkout-status")).not.toBeEmpty();

  const reset = page.getByRole("button", { name: "Reset cart and start session" });
  await reset.click();
  await expect(page.locator("#cart-count")).toHaveText("0");
  await expect(page.locator("#cart-total")).toHaveText("$0.00");
  await expect(page.locator("#checkout-status")).toBeEmpty();
  await expect(page.getByLabel("Notebook Quantity")).toBeHidden();
  await expect(page.getByLabel("Pen Quantity")).toBeHidden();

  const switches = page.getByRole("group", { name: "Bug switches" }).getByRole("combobox");
  for (const mode of await switches.all()) {
    await expect(mode).toBeDisabled();
  }
  await expect(first).toHaveValue("buggy");
  await expect(last).toHaveValue("buggy");

  await page.getByRole("button", { name: "Add Pen" }).click();
  await expect(page.locator("#cart-count")).toHaveText("1");
  await reset.click();
  await expect(page.locator("#cart-count")).toHaveText("0");
  await expect(last).toBeDisabled();
  await expect(last).toHaveValue("buggy");

  await page.getByRole("button", { name: "End session" }).click();
  await expect(first).toBeEnabled();
  await expect(last).toBeEnabled();
  await first.selectOption("fixed");
  await expect(last).toHaveValue("buggy");
});

const bugCases = [
  { id: "B01", expected: "$30.00", incorrect: "$10.00" },
  { id: "B02", expected: "2", incorrect: "1" },
  { id: "B03", expected: "$12.50", incorrect: "$2.50" },
] as const;

for (const { id, expected, incorrect } of bugCases) {
  test(id + " reproduces only in Buggy mode", async ({ page }) => {
    for (const mode of ["buggy", "fixed"] as const) {
      await page.goto("/");
      await page.getByLabel(id, { exact: true }).selectOption(mode);
      await page.getByRole("button", { name: "Reset cart and start session" }).click();

      const addNotebook = page.getByRole("button", { name: "Add Notebook" });
      const addPen = page.getByRole("button", { name: "Add Pen" });
      const penQuantity = page.getByLabel("Pen Quantity");
      const total = page.locator("#cart-total");

      if (id === "B01") {
        await addNotebook.click();
        const quantity = page.getByLabel("Notebook Quantity");
        await quantity.fill("3");
        await quantity.press("Tab");
        await expect(quantity).toHaveValue("3");
        await expect(page.locator("#amount-notebook")).toHaveText("$30.00");
      } else if (id === "B02") {
        await addPen.click();
        await addPen.click();
      } else {
        await addNotebook.click();
        await addPen.click();
        await expect(page.locator("#cart-count")).toHaveText("2");
      }

      const actual = id === "B02" ? await penQuantity.inputValue() : await total.innerText();
      if (mode === "buggy") {
        expect(actual).toBe(incorrect);
        expect(actual).not.toBe(expected);
      } else {
        expect(actual).toBe(expected);
      }
    }
  });
}

const removalAndBadgeCases = [
  { id: "B04", expected: "2", incorrect: "4" },
  { id: "B05", expected: "$2.50", incorrect: "$12.50" },
  { id: "B06", expected: "0", incorrect: "1" },
] as const;

for (const { id, expected, incorrect } of removalAndBadgeCases) {
  test(id + " reproduces only in Buggy mode", async ({ page }) => {
    for (const mode of ["buggy", "fixed"] as const) {
      await page.goto("/");
      await page.getByLabel(id, { exact: true }).selectOption(mode);
      await page.getByRole("button", { name: "Reset cart and start session" }).click();

      const addNotebook = page.getByRole("button", { name: "Add Notebook" });
      const addPen = page.getByRole("button", { name: "Add Pen" });
      const count = page.locator("#cart-count");
      const total = page.locator("#cart-total");

      if (id === "B04") {
        await addPen.click();
        const quantity = page.getByLabel("Pen Quantity");
        await quantity.fill("4");
        await quantity.press("Tab");
        await expect(count).toHaveText("4");
        await quantity.fill("2");
        await quantity.press("Tab");
        await expect(total).toHaveText("$5.00");
      } else if (id === "B05") {
        await addNotebook.click();
        await addPen.click();
        await expect(total).toHaveText("$12.50");
        await page.getByRole("button", { name: "Remove Notebook" }).click();
        await expect(page.getByLabel("Notebook Quantity")).toBeHidden();
        await expect(count).toHaveText("1");
      } else {
        await addPen.click();
        await expect(count).toHaveText("1");
        await page.getByRole("button", { name: "Remove Pen" }).click();
        await expect(page.getByText("Cart is empty", { exact: true })).toBeVisible();
        await expect(count).toBeVisible();
        await expect(total).toHaveText("$0.00");
      }

      const actual = await (id === "B05" ? total : count).innerText();
      if (mode === "buggy") {
        expect(actual).toBe(incorrect);
        expect(actual).not.toBe(expected);
      } else {
        expect(actual).toBe(expected);
      }
    }
  });
}

const quantityCases = [
  { id: "B07", expected: "$7.50", incorrect: "$2.50" },
  { id: "B08", expected: "10", incorrect: "1" },
  { id: "B09", expected: "1", incorrect: "2" },
] as const;

for (const { id, expected, incorrect } of quantityCases) {
  test(id + " reproduces only in Buggy mode", async ({ page }) => {
    for (const mode of ["buggy", "fixed"] as const) {
      await page.goto("/");
      await page.getByLabel(id, { exact: true }).selectOption(mode);
      await page.getByRole("button", { name: "Reset cart and start session" }).click();

      const addNotebook = page.getByRole("button", { name: "Add Notebook" });
      const addPen = page.getByRole("button", { name: "Add Pen" });
      const pen = page.getByLabel("Pen Quantity");
      const notebook = page.getByLabel("Notebook Quantity");

      if (id === "B07") {
        await addNotebook.click();
        await addPen.click();
        await pen.fill("3");
        await pen.press("Tab");
        await expect(page.locator("#cart-total")).toHaveText("$17.50");
      } else if (id === "B08") {
        await addPen.click();
        await pen.fill("10");
        await pen.press("Tab");
      } else {
        await addNotebook.click();
        await notebook.fill("2");
        await notebook.press("Tab");
        await expect(notebook).toHaveValue("2");
        await page.getByRole("button", { name: "Remove Notebook" }).click();
        await expect(notebook).toBeHidden();
        await addNotebook.click();
      }

      let actual: string;
      if (id === "B07") {
        actual = await page.locator("#amount-pen").innerText();
      } else {
        actual = await (id === "B08" ? pen : notebook).inputValue();
      }
      if (mode === "buggy") {
        expect(actual).toBe(incorrect);
        expect(actual).not.toBe(expected);
      } else {
        expect(actual).toBe(expected);
      }
    }
  });
}

test("B10 throws during empty checkout only in Buggy mode", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  for (const mode of ["buggy", "fixed"] as const) {
    await page.goto("/");
    await page.getByLabel("B10", { exact: true }).selectOption(mode);
    await page.getByRole("button", { name: "Reset cart and start session" }).click();
    await page.getByRole("button", { name: "Add Pen" }).click();
    await page.getByRole("button", { name: "Remove Pen" }).click();

    errors.length = 0;
    const status = page.locator("#checkout-status");
    await page.getByRole("button", { name: "Checkout" }).click();
    if (mode === "buggy") {
      await expect.poll(() => errors).toContain("Cannot check out an empty cart");
      await expect(status).toBeEmpty();
    } else {
      await expect(status).toHaveText("Cart is empty");
      expect(errors).toEqual([]);
    }
  }
});

test("the page links to a favicon that the dev server serves", async ({ page, request }) => {
  await page.goto("/");
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute("href", "/favicon.ico");
  const response = await request.get("/favicon.ico");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toMatch(/^image\//);
});

test("a session records its environment and ordered committed actions, then clears on reset", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 700 });
  await page.goto("/");

  const reset = page.getByRole("button", { name: "Reset cart and start session" });
  const addPen = page.getByRole("button", { name: "Add Pen" });
  const pen = page.getByLabel("Pen Quantity");
  await addPen.click();
  await page.getByLabel("B08", { exact: true }).selectOption("buggy");
  await reset.click();
  await page.getByText("Session trace", { exact: true }).click();

  const preview = page.locator("#session-trace");
  const readTrace = async () => JSON.parse(await preview.innerText());
  const initial = await readTrace();
  const screen = await page.evaluate(() => ({ width: window.screen.width, height: window.screen.height }));
  expect(initial).toEqual({
    environment: {
      browserFamily: "Chrome",
      browserVersion: expect.stringMatching(/^\d+(\.\d+)+$/),
      screenWidth: screen.width,
      screenHeight: screen.height,
      viewportWidth: 1024,
      viewportHeight: 700,
    },
    actions: [],
  });

  await page.getByRole("button", { name: "Add Notebook" }).click();
  await addPen.click();
  await pen.fill("10");
  expect((await readTrace()).actions).toEqual([
    { kind: "click", targetId: "add-notebook" },
    { kind: "click", targetId: "add-pen" },
  ]);
  await pen.press("Tab");
  await expect(pen).toHaveValue("1");
  expect((await readTrace()).actions).toEqual([
    { kind: "click", targetId: "add-notebook" },
    { kind: "click", targetId: "add-pen" },
    { kind: "edit", targetId: "quantity-pen", value: "10" },
  ]);

  await reset.click();
  expect(await readTrace()).toEqual(initial);
  await page.getByRole("button", { name: "End session" }).click();
  await addPen.click();
  expect(await readTrace()).toEqual(initial);
});
