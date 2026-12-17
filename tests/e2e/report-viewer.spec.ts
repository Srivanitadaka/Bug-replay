import { expect, test, type Locator } from "@playwright/test";
import type { ReportV1 } from "../../src/report";

const validReport: ReportV1 = {
  schemaVersion: 1,
  demo: { fixtureId: "empty-cart-v1", buggyCases: ["B10"] },
  environment: {
    browserFamily: "Chrome", browserVersion: "130.0",
    screenWidth: 1920, screenHeight: 1080, viewportWidth: 1280, viewportHeight: 720,
  },
  actions: [
    { kind: "click", targetId: "add-pen" },
    { kind: "edit", targetId: "quantity-pen", value: "3" },
    { kind: "edit", targetId: "quantity-pen", value: null },
    { kind: "click", targetId: "remove-pen" },
    { kind: "click", targetId: "checkout" },
  ],
  errors: [{ afterAction: 5, code: "empty-cart-checkout" }],
  expectation: { targetId: "checkout-status", observed: "", expected: "Cart is empty" },
};

async function openReport(input: Locator, contents: string) {
  await input.evaluate((element: HTMLInputElement, text) => {
    const files = new DataTransfer();
    files.items.add(new File([text], "report.json", { type: "application/json" }));
    element.files = files.files;
    element.dispatchEvent(new Event("change", { bubbles: true }));
  }, contents);
}

test("opens a local report and shows all sections and masked edits in order", async ({ page }) => {
  await page.goto("/");
  const input = page.getByLabel("Open report JSON");
  await openReport(input, JSON.stringify(validReport));

  const view = page.locator("#viewer-report");
  await expect(page.locator("#viewer-status")).toHaveText("Report v1 loaded.");
  await expect(view.getByRole("heading")).toHaveText([
    "Environment", "Demo settings", "Recorded actions", "Recorded errors", "Expected result",
  ]);
  await expect(view).toContainText("Browser: Chrome 130.0");
  await expect(view).toContainText("Screen: 1920 × 1080 CSS px");
  await expect(view).toContainText("Viewport: 1280 × 720 CSS px");
  await expect(view).toContainText("Fixture: empty-cart-v1");
  await expect(view).toContainText("Buggy: B10");
  await expect(view).toContainText("Fixed: B01, B02, B03, B04, B05, B06, B07, B08, B09");
  await expect(view.getByRole("listitem")).toHaveText([
    "Click add-pen", "Edit quantity-pen: 3", "Edit quantity-pen: (masked)", "Click remove-pen", "Click checkout",
    "empty-cart-checkout (after 5 actions)",
  ]);
  await expect(view).toContainText("Target: checkout-status");
  await expect(view).toContainText("Observed: (blank)");
  await expect(view).toContainText("Expected: Cart is empty");
});

test("renders report markup literally and clears it when a later file is invalid", async ({ page }) => {
  await page.goto("/");
  const input = page.getByLabel("Open report JSON");
  const view = page.locator("#viewer-report");
  const status = page.locator("#viewer-status");
  const markup = '<strong data-test-marker="imported">Literal text</strong>';

  await openReport(input, JSON.stringify({
    ...validReport,
    environment: { ...validReport.environment, browserFamily: markup },
    actions: [],
    errors: [],
  }));
  await expect(view).toContainText(markup);
  await expect(view.locator("[data-test-marker]")).toHaveCount(0);
  await expect(view).toContainText("No actions recorded.");
  await expect(view).toContainText("No errors recorded.");

  await openReport(input, "{ invalid");
  await expect(status).toHaveText("The selected file is not valid JSON.");
  await expect(view).toBeEmpty();

  await openReport(input, JSON.stringify({ ...validReport, schemaVersion: 2 }));
  await expect(status).toHaveText("Unsupported report version.");
  await expect(view).toBeEmpty();
});

test("exports a Playwright test with the recorded viewport and typed quantity", async ({ page }) => {
  await page.goto("/");
  const input = page.getByLabel("Open report JSON");
  const exportButton = page.getByRole("button", { name: "Export Playwright test" });
  await expect(exportButton).toBeDisabled();
  await openReport(input, JSON.stringify({
    ...validReport,
    demo: { fixtureId: "empty-cart-v1", buggyCases: ["B01"] },
    actions: [
      { kind: "click", targetId: "add-notebook" },
      { kind: "edit", targetId: "quantity-notebook", value: "3" },
    ],
    errors: [],
    expectation: { targetId: "cart-total", observed: "$10.00", expected: "$30.00" },
  }));

  const pending = page.waitForEvent("download");
  await exportButton.click();
  const file = await pending;
  expect(file.suggestedFilename()).toBe("bug-replay.spec.ts");
  let source = "";
  for await (const chunk of await file.createReadStream()) source += chunk.toString();
  expect(source).toContain('page.setViewportSize({"width":1280,"height":720})');
  expect(source).toContain('page.locator("#mode-b01").selectOption("buggy")');
  expect(source).toMatch(/reset-cart.*\n\n.*add-notebook.*\n.*quantity-notebook.*fill\("3"\).*\n.*quantity-notebook.*press\("Tab"\)/);
  expect(source).toContain('expect(page.locator("#cart-total"), "Expected result for cart-total").toHaveText("$30.00")');

  await openReport(input, JSON.stringify(validReport));
  await expect(exportButton).toBeDisabled();
  await expect(page.locator("#export-status")).toHaveText("This report has a masked edit. Its test cannot be exported.");
});
