# Ordered implementation tasks

Work on one task at a time. Add or update the relevant tests with each implementation change and run them before marking the task done.

| Order | Task | Completion check |
|---|---|---|
| 1 | Set up the browser-only app and test runners using the stack in AGENTS.md. Ask before adding dependencies. | Dev server shows the fixture page, build succeeds, and a smoke test passes in Vitest and Playwright. |
| 2 | Build the fixed cart fixture with stable control IDs, Checkout and a markable checkout status. | From reset, add both products, edit and remove a line. Verify the quantity field carries `data-replay-safe`. Check quantities, badge, line amounts and total against the spec. |
| 3 | Add independent bug switches and session reset. | Each switch changes only its own setting. Reset clears the cart and preserves modes. Modes stay locked during capture. |
| 4 | Implement B01–B03 individually. | For each spec row, run its action sequence twice. Its assertion fails with its switch buggy and passes with it fixed. |
| 5 | Implement B04–B06 individually. | Repeat the two-mode check for each row, including the empty badge. |
| 6 | Implement B07–B10 individually. | Repeat the two-mode check for each row, including two-digit quantity. For B10, add Pen, remove it, click Checkout. Verify a console error in buggy mode and “Cart is empty” with no console error in fixed mode. |
| 7 | Define the v1 report validator and fixture catalog. | Accept a valid empty-action report. Reject an unknown version, target, invalid quantity and malformed expectation. |
| 8 | Capture environment, ordered clicks and committed edits. | Two clicks and a quantity edit appear once each in order, with browser, screen and viewport fields. The recorded edit retains the validated typed quantity for replay. Reset clears the trace. |
| 9 | Apply capture-time privacy rules and record console error codes. | Use synthetic sentinel inputs. Verify passwords leave no event, private edits are masked, and raw errors and sentinel text never enter the trace. |
| 10 | Add expectation marking and Report bug download. | Mark a total, correct the expected amount, and export a valid report. Also mark a blank checkout status with the predefined empty-cart expectation. Verify marking adds no cart action and a later edit requires a new mark. |
| 11 | Add the local JSON viewer. | A valid file shows all report sections. Invalid input produces a reason and markup supplied as input never executes. |
| 12 | Export a Playwright test from the viewer. | Replay B01 from reset at the captured viewport. Verify failure at the expected-total assertion in buggy mode and success in fixed mode. Replay the typed quantity exactly. For B10, check both the checkout message and absence of console or uncaught page errors during Checkout. A masked edit blocks export. |
| 13 | Verify the full demo matrix. | For all ten cases, record, export, and run the same generated test against both modes. Check ten assertion failures and ten fixed passes, inspect exports for synthetic private values, then run unit tests, end-to-end tests and the build. |
