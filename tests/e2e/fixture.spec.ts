import { expect, test } from "@playwright/test";
import { validateReport } from "../../src/report";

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
    errors: [],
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

test("capture masks private inputs and drops passwords and raw error details", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("B10", { exact: true }).selectOption("buggy");
  const reset = page.getByRole("button", { name: "Reset cart and start session" });
  await reset.click();
  await page.getByText("Session trace", { exact: true }).click();
  await page.getByRole("button", { name: "Add Pen" }).click();

  const pen = page.locator("#quantity-pen");
  await pen.evaluate((input) => input.removeAttribute("data-replay-safe"));
  await pen.fill("private-input-sentinel");
  await pen.press("Tab");
  await pen.evaluate((input) => {
    input.setAttribute("type", "password");
    input.setAttribute("data-replay-safe", "");
  });
  await pen.fill("password-input-sentinel");
  await pen.press("Tab");

  await page.evaluate(() => console.error("console-message-sentinel", { detail: "console-argument-sentinel" }));
  await page.getByRole("button", { name: "Remove Pen" }).click();
  await page.getByRole("button", { name: "Checkout" }).click();

  const preview = page.locator("#session-trace");
  const readTrace = async () => JSON.parse(await preview.innerText());
  await expect.poll(async () => (await readTrace()).errors).toEqual([
    { afterAction: 2, code: "unknown-error" },
    { afterAction: 4, code: "empty-cart-checkout" },
  ]);
  expect((await readTrace()).actions).toEqual([
    { kind: "click", targetId: "add-pen" },
    { kind: "edit", targetId: "quantity-pen", value: null },
    { kind: "click", targetId: "remove-pen" },
    { kind: "click", targetId: "checkout" },
  ]);
  await expect(preview).not.toContainText(/sentinel|Cannot check out an empty cart/);

  await reset.click();
  expect((await readTrace()).errors).toEqual([]);
  await page.getByRole("button", { name: "End session" }).click();
  await page.evaluate(() => console.error("inactive-error-sentinel"));
  expect((await readTrace()).errors).toEqual([]);
});

test("mark and correct a total, invalidate it on edit, and download a valid report", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("B01", { exact: true }).selectOption("buggy");
  await page.getByRole("button", { name: "Reset cart and start session" }).click();
  await page.getByRole("button", { name: "Add Notebook" }).click();
  await page.getByText("Session trace", { exact: true }).click();

  const quantity = page.getByLabel("Notebook Quantity");
  await quantity.fill("2");
  await quantity.press("Tab");
  const target = page.getByLabel("Mark expected result");
  const expected = page.getByLabel("Expected value");
  const reportButton = page.getByRole("button", { name: "Report bug" });
  const preview = page.locator("#session-trace");
  const beforeMark = await preview.innerText();
  await target.selectOption("cart-total");
  await expect(page.locator("#report-observed")).toHaveText("$10.00");
  await expected.fill("bad value");
  await expect(reportButton).toBeDisabled();
  await expected.fill("$20.00");
  await expect(reportButton).toBeEnabled();
  await expect(preview).toHaveText(beforeMark);

  await quantity.fill("3");
  await quantity.press("Tab");
  await expect(reportButton).toBeDisabled();
  await expect(target).toHaveValue("");
  await target.selectOption("cart-total");
  await expected.fill("$20.00");
  await expected.fill("$30.00");

  const pendingDownload = page.waitForEvent("download");
  await reportButton.click();
  const download = await pendingDownload;
  expect(download.suggestedFilename()).toBe("bug-replay-report.json");
  let body = "";
  for await (const chunk of await download.createReadStream()) body += chunk.toString();
  const result = validateReport(JSON.parse(body));
  expect(result).toMatchObject({
    ok: true,
    report: {
      demo: { fixtureId: "empty-cart-v1", buggyCases: ["B01"] },
      actions: [
        { kind: "click", targetId: "add-notebook" },
        { kind: "edit", targetId: "quantity-notebook", value: "2" },
        { kind: "edit", targetId: "quantity-notebook", value: "3" },
      ],
      expectation: { targetId: "cart-total", observed: "$10.00", expected: "$30.00" },
    },
  });
  const frozen = await preview.innerText();
  await page.getByRole("button", { name: "Add Pen" }).click();
  expect(await preview.innerText()).toBe(frozen);
});

test("mark a blank checkout status and download its predefined expectation", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("B10", { exact: true }).selectOption("buggy");
  await page.getByRole("button", { name: "Reset cart and start session" }).click();
  await page.getByRole("button", { name: "Add Pen" }).click();
  await page.getByRole("button", { name: "Remove Pen" }).click();
  await page.getByRole("button", { name: "Checkout", exact: true }).click();

  await page.getByLabel("Mark expected result").selectOption("checkout-status");
  await expect(page.locator("#report-observed")).toHaveText("(blank)");
  await page.getByLabel("Expected checkout status").selectOption("Cart is empty");
  const pendingDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: "Report bug" }).click();
  let body = "";
  for await (const chunk of await (await pendingDownload).createReadStream()) body += chunk.toString();
  expect(validateReport(JSON.parse(body))).toMatchObject({
    ok: true,
    report: {
      actions: [
        { kind: "click", targetId: "add-pen" },
        { kind: "click", targetId: "remove-pen" },
        { kind: "click", targetId: "checkout" },
      ],
      errors: [{ afterAction: 3, code: "empty-cart-checkout" }],
      expectation: { targetId: "checkout-status", observed: "", expected: "Cart is empty" },
    },
  });
});

test("password and unapproved numerical edits cannot change reportable cart amounts", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Reset cart and start session" }).click();
  await page.getByRole("button", { name: "Add Pen" }).click();
  const pen = page.locator("#quantity-pen");
  await pen.evaluate((input) => input.removeAttribute("data-replay-safe"));
  await pen.fill("73");
  await pen.press("Tab");
  await expect(page.locator("#cart-count")).toHaveText("1");
  await expect(page.locator("#amount-pen")).toHaveText("$2.50");

  await pen.evaluate((input) => {
    input.setAttribute("type", "password");
    input.setAttribute("data-replay-safe", "");
  });
  await pen.fill("61");
  await pen.press("Tab");
  await expect(pen).toHaveValue("");
  await expect(page.locator("#cart-total")).toHaveText("$2.50");

  await page.getByLabel("Mark expected result").selectOption("cart-total");
  await page.getByLabel("Expected value").fill("$2.50");
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Report bug" }).click();
  let body = "";
  for await (const chunk of await (await pending).createReadStream()) body += chunk.toString();
  const report = JSON.parse(body);
  expect(report.actions).toEqual([
    { kind: "click", targetId: "add-pen" },
    { kind: "edit", targetId: "quantity-pen", value: null },
  ]);
  expect(report.expectation).toEqual({ targetId: "cart-total", observed: "$2.50", expected: "$2.50" });
});

test("a report above the viewer's size limit is blocked without ending the session", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Reset cart and start session" }).click();
  await page.getByLabel("Mark expected result").selectOption("cart-total");
  await page.getByLabel("Expected value").fill("$0.00");
  const downloads: string[] = [];
  await page.evaluate(() => {
    const OriginalBlob = window.Blob;
    window.Blob = class extends OriginalBlob {
      override get size() { return 1024 * 1024 + 1; }
    };
  });
  page.on("download", (download) => downloads.push(download.suggestedFilename()));
  await page.getByRole("button", { name: "Report bug" }).click();
  await expect(page.locator("#report-status")).toHaveText("Report exceeds 1 MiB. Reset and record fewer actions.");
  await expect(page.getByLabel("Expected value")).toHaveValue("$0.00");
  await expect(page.getByRole("button", { name: "End session" })).toBeEnabled();
  expect(downloads).toEqual([]);
});

test("a report download can be retried after setup fails", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Reset cart and start session" }).click();
  await page.getByLabel("Mark expected result").selectOption("cart-total");
  await page.getByLabel("Expected value").fill("$0.00");
  await page.evaluate(() => {
    const original = URL.createObjectURL;
    URL.createObjectURL = () => {
      URL.createObjectURL = original;
      throw new Error("Synthetic download setup failure");
    };
  });
  const button = page.getByRole("button", { name: "Report bug" });
  await button.click();
  await expect(page.locator("#report-status")).toHaveText("Could not start the report download. Try again.");
  await expect(page.getByLabel("Expected value")).toHaveValue("$0.00");
  await expect(page.getByRole("button", { name: "End session" })).toBeEnabled();

  const pending = page.waitForEvent("download");
  await button.click();
  expect((await pending).suggestedFilename()).toBe("bug-replay-report.json");
  await expect(page.getByRole("button", { name: "End session" })).toBeDisabled();
});
