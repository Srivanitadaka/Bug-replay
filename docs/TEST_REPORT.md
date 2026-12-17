# Bug Replay v1 test report

Test stage · 2026-12-17 · PR #4

## Test counts

| Check | Result |
|---|---|
| `npm test` | 18 unit tests passed |
| `npm run test:e2e` | 28 Playwright tests passed in Chromium, including 5 new tests |
| `npm run build` | Passed |
| Exported demo matrix | 10 expected assertion failures in Buggy mode and 10 passes in Fixed mode, in separate runs from the suite counts above |

## Exported demo results

Each exported test was run with its recorded bug enabled and again with every bug switch set to Fixed.

| Case | Buggy mode | Fixed mode |
|---|---|---|
| B01 | Failed. Total stayed at $10.00. | Passed. Total was $30.00. |
| B02 | Failed. Pen quantity stayed at 1. | Passed. Pen quantity was 2. |
| B03 | Failed. Total was $2.50. | Passed. Total was $12.50. |
| B04 | Failed. Item count stayed at 4. | Passed. Item count was 2. |
| B05 | Failed. Total stayed at $12.50. | Passed. Total was $2.50. |
| B06 | Failed. Item count stayed at 1. | Passed. Item count was 0. |
| B07 | Failed. Pen line amount was $2.50. | Passed. Pen line amount was $7.50. |
| B08 | Failed. Entering 10 showed quantity 1. | Passed. The field showed 10. |
| B09 | Failed. Re-adding Notebook restored quantity 2. | Passed. Quantity started at 1. |
| B10 | Failed. Checkout status was blank and the page threw an error. | Passed. Checkout showed “Cart is empty” with zero checkout errors. |

## Coverage gaps and results

| Gap | New coverage |
|---|---|
| Malformed input after a successful import | Empty and truncated JSON, plus a JSON array, clear the previous report and disable export. |
| Oversized input | A valid file exactly 1 MiB opens. One additional byte triggers an error and clears the previous export. |
| Masked edit | A report containing an edit with a masked value disables export. Importing a clean report restores it. |
| Quoted text and script tags | Browser metadata renders as literal text and stays out of the downloaded source. Script-like text in the expected-result field fails validation and disables export. |
| Empty actions | The viewer displays an empty action list and exports a test that resets the cart and asserts the expected value. |

The full-matrix check also scanned the report and test downloads for synthetic private values and raw error details. The scan found none. A separate report with a masked edit blocked test export.

## Bug fixed

The viewer previously loaded an oversized report. The new boundary test reproduced it. The viewer now checks the file size before reading or parsing it and reports the 1 MiB limit.

## Known limitations

- The viewer accepts v1 reports up to 1 MiB. A replay requires every recorded edit to have an available value.
- Generated tests target the demo cart and its known controls. They apply the recorded viewport. The physical screen, original browser session, and network or server state are outside the replay.
- This run used Chromium for browser verification. The hostile-text checks cover the specific metadata and expected-result cases above.
