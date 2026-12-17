import { expect, test } from "vitest";
import { validateReport, type ReportV1 } from "../src/report";

const emptyReport: ReportV1 = {
  schemaVersion: 1,
  demo: { fixtureId: "empty-cart-v1", buggyCases: [] },
  environment: {
    browserFamily: "Chromium",
    browserVersion: "unknown",
    screenWidth: 1440,
    screenHeight: 900,
    viewportWidth: 1280,
    viewportHeight: 720,
  },
  actions: [],
  errors: [],
  expectation: { targetId: "cart-total", observed: "$0.00", expected: "$0.00" },
};

test("accepts a valid report with no actions or errors", () => {
  expect(validateReport(emptyReport)).toEqual({ ok: true, report: emptyReport });
});

test("accepts catalogued actions, a masked edit and the B10 expectation", () => {
  const report = {
    ...emptyReport,
    demo: { ...emptyReport.demo, buggyCases: ["B10"] },
    actions: [
      { kind: "click", targetId: "add-pen" },
      { kind: "edit", targetId: "quantity-pen", value: "10" },
      { kind: "edit", targetId: "quantity-pen", value: null },
      { kind: "click", targetId: "remove-pen" },
      { kind: "click", targetId: "checkout" },
    ],
    errors: [{ afterAction: 5, code: "empty-cart-checkout" }],
    expectation: { targetId: "checkout-status", observed: "", expected: "Cart is empty" },
  };
  expect(validateReport(report)).toEqual({ ok: true, report });
});

test.each([
  ["unsupported version", { schemaVersion: 2 }, "Unsupported report version."],
  ["unknown fixture", { demo: { ...emptyReport.demo, fixtureId: "other" } }, "Invalid demo configuration."],
  ["duplicate bug case", { demo: { ...emptyReport.demo, buggyCases: ["B01", "B01"] } }, "Invalid or duplicate bug case."],
  ["zero viewport width", { environment: { ...emptyReport.environment, viewportWidth: 0 } }, "Invalid browser or screen details."],
  ["unknown action target", { actions: [{ kind: "click", targetId: "reset-cart" }] }, "Invalid action kind, target, or value."],
  ["wrong action kind for target", { actions: [{ kind: "click", targetId: "quantity-pen" }] }, "Invalid action kind, target, or value."],
  ["out-of-range quantity", { actions: [{ kind: "edit", targetId: "quantity-pen", value: "100" }] }, "Invalid action kind, target, or value."],
  ["raw error message", { errors: [{ afterAction: 0, code: "unknown-error", message: "arbitrary text" }] }, "Invalid console error code or action index."],
  ["out-of-range error index", { errors: [{ afterAction: 1, code: "unknown-error" }] }, "Invalid console error code or action index."],
  ["unknown expectation target", { expectation: { targetId: "checkout", observed: "", expected: "" } }, "Invalid expectation target or display value."],
  ["malformed currency", { expectation: { ...emptyReport.expectation, expected: "$5" } }, "Invalid expectation target or display value."],
  ["arbitrary checkout status", { expectation: { targetId: "checkout-status", observed: "arbitrary text", expected: "Cart is empty" } }, "Invalid expectation target or display value."],
  ["extra report field", { rawMessage: "arbitrary text" }, "Invalid report fields."],
])("rejects %s", (_name, change, reason) => {
  expect(validateReport({ ...emptyReport, ...change })).toEqual({ ok: false, reason });
});
