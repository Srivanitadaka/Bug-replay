import { bugCaseIds } from "./fixture";
import { validateReport, type ReportV1 } from "./report";

const input = document.querySelector<HTMLInputElement>("#viewer-file")!;
const status = document.querySelector("#viewer-status")!;
const reportView = document.querySelector("#viewer-report")!;
let selection = 0;

function textElement(tag: "h3" | "p" | "li", text: string) {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
}

function addSection(title: string, lines: string[], ordered = false) {
  reportView.append(textElement("h3", title));
  if (ordered) {
    const list = document.createElement("ol");
    for (const line of lines) list.append(textElement("li", line));
    reportView.append(list);
  } else {
    for (const line of lines) reportView.append(textElement("p", line));
  }
}

function displayReport(report: ReportV1) {
  const { demo, environment, actions, errors, expectation } = report;
  addSection("Environment", [
    "Browser: " + environment.browserFamily + " " + environment.browserVersion,
    "Screen: " + environment.screenWidth + " × " + environment.screenHeight + " CSS px",
    "Viewport: " + environment.viewportWidth + " × " + environment.viewportHeight + " CSS px",
  ]);

  const fixedCases = bugCaseIds.filter((id) => !demo.buggyCases.includes(id));
  addSection("Demo settings", [
    "Fixture: " + demo.fixtureId,
    "Buggy: " + (demo.buggyCases.join(", ") || "None"),
    "Fixed: " + (fixedCases.join(", ") || "None"),
  ]);

  const steps = actions.map((action) => action.kind === "click"
    ? "Click " + action.targetId
    : "Edit " + action.targetId + ": " + (action.value ?? "(masked)"));
  addSection("Recorded actions", steps.length ? steps : ["No actions recorded."], steps.length > 0);

  const recordedErrors = errors.map(({ code, afterAction }) => code + " (after " + afterAction + " actions)");
  addSection("Recorded errors", recordedErrors.length ? recordedErrors : ["No errors recorded."], recordedErrors.length > 0);

  addSection("Expected result", [
    "Target: " + expectation.targetId,
    "Observed: " + (expectation.observed || "(blank)"),
    "Expected: " + expectation.expected,
  ]);
}

input.addEventListener("change", async () => {
  const request = ++selection;
  const file = input.files?.[0];
  reportView.replaceChildren();
  status.textContent = file ? "Reading report…" : "";
  if (!file) return;

  let contents: string;
  try {
    contents = await file.text();
  } catch {
    if (request === selection) status.textContent = "Could not read the selected file.";
    return;
  }
  if (request !== selection) return;

  let value: unknown;
  try {
    value = JSON.parse(contents);
  } catch {
    status.textContent = "The selected file is not valid JSON.";
    return;
  }

  const result = validateReport(value);
  if (!result.ok) {
    status.textContent = result.reason;
    return;
  }

  displayReport(result.report);
  status.textContent = "Report v" + result.report.schemaVersion + " loaded.";
});
