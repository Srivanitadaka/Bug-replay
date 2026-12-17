import { downloadFile } from "./download";
import { cartCountTarget, cartProducts, cartTotalTarget, checkoutStatusTarget } from "./fixture";
import { maxReportBytes, validateReport, type ReportV1 } from "./report";

const targets = [
  { id: cartTotalTarget, label: "Cart total", placeholder: "$30.00" },
  { id: cartCountTarget, label: "Item count", placeholder: "2" },
  ...cartProducts.flatMap((product) => [
    { id: product.quantityTarget, label: product.name + " quantity", placeholder: "3" },
    { id: product.amountTarget, label: product.name + " line amount", placeholder: "$7.50" },
  ]),
  { id: checkoutStatusTarget, label: "Checkout status", placeholder: "" },
];

type Mark = Pick<ReportV1["expectation"], "targetId" | "observed">;

export function setupReportForm(readDraft: () => Omit<ReportV1, "expectation"> | undefined, finishSession: () => void) {
  const form = document.querySelector<HTMLFormElement>("#report-form")!;
  const targetSelect = document.querySelector<HTMLSelectElement>("#report-target")!;
  const observed = document.querySelector("#report-observed")!;
  const numberField = document.querySelector<HTMLElement>("#report-number-field")!;
  const expectedInput = document.querySelector<HTMLInputElement>("#report-expected")!;
  const checkoutField = document.querySelector<HTMLElement>("#report-checkout-field")!;
  const expectedCheckout = document.querySelector<HTMLSelectElement>("#report-checkout")!;
  const status = document.querySelector("#report-status")!;
  const submit = document.querySelector<HTMLButtonElement>("#report-bug")!;
  let mark: Mark | undefined;

  targetSelect.add(new Option("Choose a cart value", ""));
  for (const target of targets) targetSelect.add(new Option(target.label, target.id));

  function clearFields() {
    mark = undefined;
    observed.textContent = "";
    expectedInput.value = "";
    expectedCheckout.value = "";
    numberField.hidden = checkoutField.hidden = true;
    status.textContent = "";
    submit.disabled = true;
  }

  function clear(active: boolean) {
    targetSelect.value = "";
    targetSelect.disabled = !active;
    clearFields();
  }

  function validateMark() {
    const draft = readDraft();
    if (!draft || !mark) return;
    const expected = mark.targetId === checkoutStatusTarget ? expectedCheckout.value : expectedInput.value.trim();
    if (!expected) return;
    return validateReport({ ...draft, expectation: { ...mark, expected } });
  }

  function updateSubmit() {
    const result = validateMark();
    submit.disabled = !result?.ok;
    status.textContent = result && !result.ok ? "Enter a value in the format shown." : "";
  }

  targetSelect.addEventListener("change", () => {
    clearFields();
    const target = targets.find(({ id }) => id === targetSelect.value);
    if (!target || !readDraft()) return;

    const element = document.getElementById(target.id);
    if (!element || element.closest("[hidden]") || (element instanceof HTMLInputElement
      && (element.type === "password" || !element.hasAttribute("data-replay-safe")))) {
      status.textContent = "Choose a value currently shown in the cart.";
      return;
    }

    const value = element instanceof HTMLInputElement ? element.value : element.textContent ?? "";
    mark = { targetId: target.id, observed: value };
    observed.textContent = value || "(blank)";
    checkoutField.hidden = target.id !== checkoutStatusTarget;
    numberField.hidden = !checkoutField.hidden;
    expectedInput.placeholder = target.placeholder;
  });

  expectedInput.addEventListener("input", updateSubmit);
  expectedCheckout.addEventListener("change", updateSubmit);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const result = validateMark();
    if (!result?.ok) return;

    try {
      const file = new Blob([JSON.stringify(result.report, null, 2) + "\n"], { type: "application/json" });
      if (file.size > maxReportBytes) {
        status.textContent = "Report exceeds 1 MiB. Reset and record fewer actions.";
        return;
      }
      downloadFile("bug-replay-report.json", file);
    } catch {
      status.textContent = "Could not start the report download. Try again.";
      return;
    }
    finishSession();
    status.textContent = "Report download started.";
  });

  return { clear };
}
