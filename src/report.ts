import {
  bugCaseIds, cartCountTarget, cartProducts, cartTotalTarget, checkoutStatusTarget, checkoutTarget,
  emptyCartStatus, emptyCheckoutError, fixtureId, parseQuantity, readyCheckoutStatus,
} from "./fixture";

export const maxReportBytes = 1024 * 1024;

const clickTargets = [checkoutTarget, ...cartProducts.flatMap(({ addTarget, removeTarget }) => [addTarget, removeTarget])];
const editTargets = cartProducts.map(({ quantityTarget }) => quantityTarget);
const amountTargets = [cartTotalTarget, ...cartProducts.map(({ amountTarget }) => amountTarget)];
const errorCodes = [emptyCheckoutError.code, "unknown-error"] as const;
const observedCheckoutStatuses = ["", emptyCartStatus, readyCheckoutStatus] as const;

type ReportAction =
  | { kind: "click"; targetId: (typeof clickTargets)[number] }
  | { kind: "edit"; targetId: (typeof editTargets)[number]; value: string | null };

type ReportError = { afterAction: number; code: (typeof errorCodes)[number] };

type ReportExpectation = {
  targetId: (typeof editTargets)[number] | (typeof amountTargets)[number] | typeof cartCountTarget | typeof checkoutStatusTarget;
  observed: string;
  expected: string;
};

export type ReportV1 = {
  schemaVersion: 1;
  demo: { fixtureId: typeof fixtureId; buggyCases: (typeof bugCaseIds)[number][] };
  environment: {
    browserFamily: string;
    browserVersion: string;
    screenWidth: number;
    screenHeight: number;
    viewportWidth: number;
    viewportHeight: number;
  };
  actions: ReportAction[];
  errors: ReportError[];
  expectation: ReportExpectation;
};

function hasFields(value: unknown, ...fields: string[]): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    && Object.keys(value).length === fields.length
    && fields.every((field) => Object.hasOwn(value, field));
}

function isListed<T>(value: unknown, options: readonly T[]): value is T {
  return options.some((option) => option === value);
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

function isEnvironment(value: unknown): value is ReportV1["environment"] {
  return hasFields(value, "browserFamily", "browserVersion", "screenWidth", "screenHeight", "viewportWidth", "viewportHeight")
    && typeof value.browserFamily === "string" && value.browserFamily.trim().length > 0
    && typeof value.browserVersion === "string" && value.browserVersion.trim().length > 0
    && isPositiveInteger(value.screenWidth) && isPositiveInteger(value.screenHeight)
    && isPositiveInteger(value.viewportWidth) && isPositiveInteger(value.viewportHeight);
}

function isQuantity(value: string): boolean {
  return parseQuantity(value) !== undefined;
}

function isAction(value: unknown): value is ReportAction {
  if (hasFields(value, "kind", "targetId") && value.kind === "click") {
    return isListed(value.targetId, clickTargets);
  }
  return hasFields(value, "kind", "targetId", "value") && value.kind === "edit"
    && isListed(value.targetId, editTargets)
    && (value.value === null || (typeof value.value === "string" && isQuantity(value.value)));
}

function isReportError(value: unknown, earliest: number, actionCount: number): value is ReportError {
  return hasFields(value, "afterAction", "code")
    && isListed(value.code, errorCodes)
    && typeof value.afterAction === "number" && Number.isSafeInteger(value.afterAction)
    && value.afterAction >= earliest && value.afterAction <= actionCount;
}

function isCartCount(value: string): boolean {
  return /^(?:0|[1-9][0-9]{0,2})$/.test(value) && Number(value) <= cartProducts.length * 99;
}

function isAmount(value: string): boolean {
  return /^\$(?:0|[1-9][0-9]{0,2}(?:,[0-9]{3})*)\.[0-9]{2}$/.test(value);
}

function isExpectation(value: unknown): value is ReportExpectation {
  if (!hasFields(value, "targetId", "observed", "expected")
      || typeof value.observed !== "string" || typeof value.expected !== "string") return false;

  const { targetId, observed, expected } = value;
  if (targetId === checkoutStatusTarget) {
    return expected === emptyCartStatus && isListed(observed, observedCheckoutStatuses);
  }
  if (targetId === cartCountTarget) return isCartCount(observed) && isCartCount(expected);
  if (isListed(targetId, editTargets)) return isQuantity(observed) && isQuantity(expected);
  return isListed(targetId, amountTargets) && isAmount(observed) && isAmount(expected);
}

export function validateReport(value: unknown): { ok: true; report: ReportV1 } | { ok: false; reason: string } {
  if (!hasFields(value, "schemaVersion", "demo", "environment", "actions", "errors", "expectation")) {
    return { ok: false, reason: "Invalid report fields." };
  }
  if (value.schemaVersion !== 1) return { ok: false, reason: "Unsupported report version." };

  const { demo, environment, actions, errors, expectation } = value;
  if (!hasFields(demo, "fixtureId", "buggyCases") || demo.fixtureId !== fixtureId || !Array.isArray(demo.buggyCases)) {
    return { ok: false, reason: "Invalid demo configuration." };
  }
  const buggyCases = Array.from(demo.buggyCases as unknown[]);
  if (!buggyCases.every((id) => isListed(id, bugCaseIds)) || new Set(buggyCases).size !== buggyCases.length) {
    return { ok: false, reason: "Invalid or duplicate bug case." };
  }
  if (!isEnvironment(environment)) return { ok: false, reason: "Invalid browser or screen details." };

  if (!Array.isArray(actions) || !Array.from(actions as unknown[]).every(isAction)) {
    return { ok: false, reason: "Invalid action kind, target, or value." };
  }
  if (!Array.isArray(errors)) return { ok: false, reason: "Invalid error list." };
  let previous = 0;
  for (const error of errors as unknown[]) {
    if (!isReportError(error, previous, actions.length)) {
      return { ok: false, reason: "Invalid console error code or action index." };
    }
    previous = error.afterAction;
  }
  if (!isExpectation(expectation)) return { ok: false, reason: "Invalid expectation target or display value." };

  return { ok: true, report: value as ReportV1 };
}
