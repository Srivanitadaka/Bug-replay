# Bug Replay v1 code review

Review stage · PR #5 · Reviewed `main` at `83dad09`

## Findings and disposition

| Severity | Finding on main | Disposition and regression coverage |
|---|---|---|
| High | The quantity handler could apply a numeric password or an unapproved numeric value to the cart. A later mark could disclose the value through the item count, line amount, or total. | Fixed in `src/main.ts`. Password edits are discarded and cleared. Unapproved edits produce a masked step and restore the previous quantity. The browser test enters both kinds of numeric input, checks the cart outputs, and inspects the downloaded report. |
| Medium | The recorder could generate a report larger than the viewer's 1 MiB limit and end the session. | Fixed in `src/report-form.ts` and `src/report-viewer.ts`. Both use the same byte limit. The recorder checks the serialized blob and keeps the session and mark when export is blocked. A browser test simulates an oversized serialized blob and checks that no download starts. |
| Medium | A download setup failure could discard the recorded report or leave the test exporter without an error message. | Fixed in `src/report-form.ts`, `src/report-viewer.ts`, and `src/download.ts`. The report session ends after download initiation succeeds. Both controls display a retry message on setup failure. Browser tests simulate a failure and verify that the report and the generated test each download on retry. |
| Low | The generated reset selector duplicates the page's reset ID. A future rename requires updating both places. | Deferred. The current ID is stable, and browser coverage verifies that exported tests target it. |

## Other checks

- The viewer renders imported content as text. The existing hostile-metadata test checks that it stays literal in the viewer and out of generated source.
- The report validator restricts action targets, quantities, and expectations before generation. The generator serializes accepted data as literals.
- Generated cart controls use stable IDs. The spec comparison found the report size mismatch and privacy behavior recorded above.
- Download feedback covers synchronous setup errors. The browser controls the destination and completion of the save.

## Verification

The build passed. All 18 unit tests and 32 browser tests passed, including four new regression tests.
