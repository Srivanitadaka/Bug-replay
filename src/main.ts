import {
  bugCaseIds, cartCountTarget, cartProducts, cartTotalTarget, checkoutStatusTarget, checkoutTarget,
  emptyCartStatus, emptyCheckoutError, fixtureId, formatAmount, parseQuantity, readyCheckoutStatus,
} from "./fixture";
import type { ReportV1 } from "./report";
import { setupReportForm } from "./report-form";
import { readEnvironment } from "./trace";
import "./report-viewer";

const productList = document.querySelector("#products")!;
const cartLines = document.querySelector("#cart-lines")!;
const lineTemplate = document.querySelector<HTMLTemplateElement>("#cart-line")!;
const cartCount = document.querySelector("#" + cartCountTarget)!;
const cartTotal = document.querySelector("#" + cartTotalTarget)!;
const cartEmpty = document.querySelector("#cart-empty")!;
const checkout = document.querySelector("#" + checkoutTarget)!;
const checkoutStatus = document.querySelector("#" + checkoutStatusTarget)!;

const tracePreview = document.querySelector("#session-trace")!;
let trace: Pick<ReportV1, "environment" | "actions" | "errors"> | undefined;

function recordAction(action: ReportV1["actions"][number]) {
  if (!bugModes.disabled || !trace) return;
  reportForm.clear(true);
  trace.actions.push(action);
  tracePreview.textContent = JSON.stringify(trace, null, 2);
}

function recordError(code: ReportV1["errors"][number]["code"]) {
  if (!bugModes.disabled || !trace) return;
  trace.errors.push({ afterAction: trace.actions.length, code });
  tracePreview.textContent = JSON.stringify(trace, null, 2);
}

class EmptyCheckoutError extends Error {}

let lastAddedProduct: (typeof cartProducts)[number] | undefined;

function isBuggy(caseId: string): boolean {
  return document.querySelector<HTMLSelectElement>("#mode-" + caseId)?.value === "buggy";
}

type CartDisplayUpdate = {
  updateTotal?: boolean;
  updateCount?: boolean;
};

const lines = cartProducts.map((product) => {
  const productRow = document.createElement("li");
  const addButton = document.createElement("button");
  addButton.id = product.addTarget;
  addButton.type = "button";
  addButton.textContent = "Add " + product.name;
  productRow.append(formatAmount(product.priceInCents) + " ", addButton);
  productList.append(productRow);

  const row = lineTemplate.content.firstElementChild!.cloneNode(true) as HTMLLIElement;
  const input = row.querySelector("input")!;
  const amount = row.querySelector("output")!;
  const removeButton = row.querySelector("button")!;
  input.id = product.quantityTarget;
  row.querySelector("label")!.prepend(product.name + " ");
  amount.id = product.amountTarget;
  removeButton.id = product.removeTarget;
  removeButton.textContent = "Remove " + product.name;
  cartLines.append(row);

  const line = { product, quantity: 0, removedQuantity: 0, row, input, amount, addButton };

  function setQuantity(quantity: number, displayUpdate?: CartDisplayUpdate) {
    line.quantity = quantity;
    checkoutStatus.textContent = "";
    renderCart(displayUpdate);
  }

  addButton.addEventListener("click", () => {
    recordAction({ kind: "click", targetId: product.addTarget });
    // B02 ignores a repeat click on Add Pen.
    if (product.id === "pen" && line.quantity > 0 && isBuggy("b02")) return;
    lastAddedProduct = product;
    // B09 restores the removed Notebook quantity on the next add.
    if (product.id === "notebook" && line.quantity === 0 && isBuggy("b09")) {
      setQuantity(line.removedQuantity || 1);
      return;
    }
    setQuantity(line.quantity + 1);
  });
  input.addEventListener("change", () => {
    if (input.type === "password") {
      input.value = "";
      return;
    }
    if (!input.hasAttribute("data-replay-safe")) {
      recordAction({ kind: "edit", targetId: product.quantityTarget, value: null });
      input.value = String(line.quantity);
      return;
    }
    const enteredQuantity = parseQuantity(input.value);
    if (enteredQuantity === undefined) {
      input.value = String(line.quantity);
      return;
    }
    recordAction({ kind: "edit", targetId: product.quantityTarget, value: String(enteredQuantity) });
    // B08 keeps just the first digit of a valid Pen quantity.
    const quantity = product.id === "pen" && isBuggy("b08")
      ? Number(String(enteredQuantity)[0])
      : enteredQuantity;
    // B01 leaves the displayed total unchanged after a Notebook edit.
    // B04 leaves the count unchanged after a decrease in Pen quantity.
    setQuantity(quantity, {
      updateTotal: product.id !== "notebook" || !isBuggy("b01"),
      updateCount: product.id !== "pen" || quantity >= line.quantity || !isBuggy("b04"),
    });
  });
  removeButton.addEventListener("click", () => {
    recordAction({ kind: "click", targetId: product.removeTarget });
    line.removedQuantity = line.quantity;
    const willBeEmpty = lines.every((other) => other === line || other.quantity === 0);
    // B05 keeps Notebook in the displayed total. B06 keeps the badge on an empty cart.
    setQuantity(0, {
      updateTotal: product.id !== "notebook" || !isBuggy("b05"),
      updateCount: !willBeEmpty || !isBuggy("b06"),
    });
  });
  return line;
});

function renderCart({ updateTotal = true, updateCount = true }: CartDisplayUpdate = {}) {
  let items = 0;
  let total = 0;
  let lastAddedAmount: number | undefined;
  for (const { product, quantity, row, input, amount, addButton } of lines) {
    const lineAmount = product.priceInCents * quantity;
    items += quantity;
    total += lineAmount;
    if (product === lastAddedProduct && quantity > 0) lastAddedAmount = lineAmount;
    row.hidden = quantity === 0;
    if (input.value !== String(quantity)) input.value = String(quantity);
    // B07 shows the Pen unit price in place of its line amount.
    const displayedAmount = product.id === "pen" && isBuggy("b07") ? product.priceInCents : lineAmount;
    amount.textContent = formatAmount(displayedAmount);
    addButton.disabled = quantity === 99;
  }
  if (updateCount) cartCount.textContent = String(items);
  if (updateTotal) {
    // B03 displays only the line amount of the last product added.
    cartTotal.textContent = formatAmount(isBuggy("b03") ? lastAddedAmount ?? total : total);
  }
  cartEmpty.textContent = items === 0 ? emptyCartStatus : "";
}

checkout.addEventListener("click", () => {
  recordAction({ kind: "click", targetId: checkoutTarget });
  const hasItems = lines.some((line) => line.quantity > 0);
  if (!hasItems && isBuggy("b10")) {
    throw new EmptyCheckoutError(emptyCheckoutError.message);
  }
  checkoutStatus.textContent = hasItems
    ? readyCheckoutStatus
    : emptyCartStatus;
});

renderCart();

const bugModes = document.querySelector<HTMLFieldSetElement>("#bug-modes")!;
const bugSwitches = document.querySelector("#bug-switches")!;
const sessionStatus = document.querySelector("#session-status")!;
const resetCart = document.querySelector("#reset-cart")!;
const endSession = document.querySelector<HTMLButtonElement>("#end-session")!;

for (const caseId of bugCaseIds) {
  const row = document.createElement("li");
  const label = document.createElement("label");
  const mode = document.createElement("select");
  mode.id = "mode-" + caseId.toLowerCase();
  mode.add(new Option("Fixed", "fixed"));
  mode.add(new Option("Buggy", "buggy"));
  label.htmlFor = mode.id;
  label.textContent = caseId + " ";
  row.append(label, mode);
  bugSwitches.append(row);
}

function setSessionActive(active: boolean) {
  bugModes.disabled = active;
  reportForm.clear(active);
  endSession.disabled = !active;
  sessionStatus.textContent = active
    ? "Session active. Bug switches are locked."
    : "Choose bug modes before starting a session.";
}

resetCart.addEventListener("click", () => {
  lastAddedProduct = undefined;
  for (const line of lines) {
    line.quantity = 0;
    line.removedQuantity = 0;
  }
  checkoutStatus.textContent = "";
  renderCart();
  trace = { environment: readEnvironment(window), actions: [], errors: [] };
  tracePreview.textContent = JSON.stringify(trace, null, 2);
  setSessionActive(true);
});

endSession.addEventListener("click", () => setSessionActive(false));
const reportForm = setupReportForm(() => {
  if (!trace || !bugModes.disabled) return;
  return {
    schemaVersion: 1,
    demo: { fixtureId, buggyCases: bugCaseIds.filter((id) => isBuggy(id.toLowerCase())) },
    ...trace,
  };
}, () => setSessionActive(false));

setSessionActive(false);

const originalConsoleError = console.error.bind(console);
console.error = (...args: unknown[]) => {
  recordError("unknown-error");
  originalConsoleError(...args);
};

window.addEventListener("error", (event) => {
  recordError(event.error instanceof EmptyCheckoutError ? emptyCheckoutError.code : "unknown-error");
});
window.addEventListener("unhandledrejection", () => recordError("unknown-error"));
