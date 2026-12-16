import { cartProducts, checkoutStatusTarget, checkoutTarget } from "./fixture";
import type { ReportV1 } from "./report";

const checkoutSupport = [
  "  const checkoutErrors: string[] = [];",
  "  async function clickCheckout() {",
  "    const onConsole = (message: ConsoleMessage) => {",
  '      if (message.type() === "error") checkoutErrors.push("console error");',
  "    };",
  '    const onPageError = () => checkoutErrors.push("uncaught page error");',
  '    page.on("console", onConsole);',
  '    page.on("pageerror", onPageError);',
  "    try {",
  '      await page.locator("#checkout").click();',
  "    } finally {",
  '      page.off("console", onConsole);',
  '      page.off("pageerror", onPageError);',
  "    }",
  "  }",
  "",
];

export function generatePlaywrightTest(report: ReportV1): { source: string } | { reason: string } {
  const { viewportWidth, viewportHeight } = report.environment;
  const { targetId, expected } = report.expectation;
  const checksCheckout = targetId === checkoutStatusTarget;
  const source = [
    checksCheckout
      ? 'import { expect, test, type ConsoleMessage } from "@playwright/test";'
      : 'import { expect, test } from "@playwright/test";',
    "",
    "declare const process: { env: { BUG_REPLAY_MODE?: string } };",
    "",
    '// Set BUG_REPLAY_MODE=fixed to run the same steps with every switch fixed.',
    'test("Replay Bug Replay report", async ({ page }) => {',
    "  await page.setViewportSize(" + JSON.stringify({ width: viewportWidth, height: viewportHeight }) + ");",
    '  await page.goto("/");',
    '  if (process.env.BUG_REPLAY_MODE !== "fixed") {',
  ];

  for (const bug of report.demo.buggyCases) {
    source.push("    await page.locator(" + JSON.stringify("#mode-" + bug.toLowerCase()) + ').selectOption("buggy");');
  }
  source.push("  }", '  await page.locator("#reset-cart").click();', "");

  if (checksCheckout) source.push(...checkoutSupport);
  for (const action of report.actions) {
    const locator = "page.locator(" + JSON.stringify("#" + action.targetId) + ")";
    if (action.kind === "edit") {
      if (action.value === null) return { reason: "This report has a masked edit. Its test cannot be exported." };
      source.push("  await " + locator + ".fill(" + JSON.stringify(action.value) + ");");
      source.push("  await " + locator + '.press("Tab");');
    } else if (checksCheckout && action.targetId === checkoutTarget) {
      source.push("  await clickCheckout();");
    } else {
      source.push("  await " + locator + ".click();");
    }
  }

  const locator = "page.locator(" + JSON.stringify("#" + targetId) + ")";
  const matcher = cartProducts.some((product) => product.quantityTarget === targetId) ? "toHaveValue" : "toHaveText";
  source.push("");
  if (checksCheckout) {
    source.push('  expect.soft(checkoutErrors, "Checkout should produce no errors").toEqual([]);');
    source.push("  await expect.soft(" + locator + ', "Expected checkout status").' + matcher + "(" + JSON.stringify(expected) + ");");
  } else {
    source.push("  await expect(" + locator + ", " + JSON.stringify("Expected result for " + targetId)
      + ")." + matcher + "(" + JSON.stringify(expected) + ");");
  }
  source.push("});", "");
  return { source: source.join("\n") };
}
