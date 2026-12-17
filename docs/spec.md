# Bug Replay v1 specification

## Demo shop cart

This is a planned demo for solo developers and small teams. Each recording starts with an empty cart, a Notebook ($10.00) and a Pen ($2.50). Add places one unit in the cart. Each line supports a whole-number quantity from 1 to 99 and a Remove button. The item count sums quantities. The total sums line amounts in cents and displays USD with two decimal places. The Checkout button stays enabled even when the cart is empty. Its status field is always available for marking, including when blank. The badge and total remain visible when the cart is empty.

Give each case below its own buggy/fixed switch. Default all ten to fixed. Choose modes before starting a session, then reset the cart and lock the switches during recording. Verify one buggy switch at a time with the other nine fixed. Switches belong to the demo setup and stay outside the replayed actions so the same test can exercise either mode.

| ID | Actions from an empty cart | Planned buggy behavior | Expected result in fixed mode |
|---|---|---|---|
| B01 | Add Notebook, change quantity to 3 | Total stays at $10.00 | Total $30.00 |
| B02 | Add Pen twice | Second add is ignored | Pen quantity 2 |
| B03 | Add Notebook, then Pen | Total includes only the last product | Total $12.50 |
| B04 | Add Pen, set quantity to 4, then 2 | Badge retains the higher count | Badge 2 |
| B05 | Add Notebook and Pen, remove Notebook | Total still includes Notebook | Total $2.50 |
| B06 | Add Pen, then remove it | Empty cart retains its previous badge | Badge 0 |
| B07 | Add Notebook and Pen, set Pen quantity to 3 | Pen line amount uses the unit price alone | Pen line amount $7.50 |
| B08 | Add Pen, set quantity to 10 | Quantity accepts only the first digit | Pen quantity 10 |
| B09 | Add Notebook, set quantity to 2, remove it, then add it again | Re-added line restores the old quantity | Notebook quantity 1 |
| B10 | Add Pen, remove it, click Checkout | Checkout throws a console error | Checkout shows “Cart is empty” with no console error |

## Recording and marking the expected value

Start recording on demo reset. Capture cart actions in order using stable, catalogued control IDs. Record a click once and a quantity edit once on commit. To mark an expectation, the reporter selects a badge, quantity, line amount or total and supplies the correct displayed number or currency amount. For checkout, select the status field and choose the predefined expectation “Cart is empty” with no console error. Show the selected target, observed value and expected value together so the reporter can correct the mark. Marking consumes the selection click. A subsequent cart action clears the mark so it cannot describe an earlier state. With a valid mark, **Report bug** freezes the session and downloads the JSON locally.

## Report JSON, version 1

The root is one object. All fields below are required. Extra fields are rejected. Arrays may be empty. IDs come from the demo catalog and dimensions are positive integers in CSS pixels.

| Field | Type and meaning |
|---|---|
| schemaVersion | Integer 1 |
| demo | Object with fixtureId (empty-cart-v1) and buggyCases, an array of distinct B01–B10 IDs active during capture |
| environment | Object with browserFamily and browserVersion strings (unknown if unavailable), screenWidth and screenHeight, and viewportWidth and viewportHeight |
| actions | Ordered array of objects with kind (click or edit) and targetId. An edit also carries a value, either a validated quantity string or null for a masked edit |
| errors | Ordered array of objects with afterAction (number of committed actions so far) and code (empty-cart-checkout or unknown-error) |
| expectation | Object with targetId and observed and expected strings, validated against the target's display format |

## Privacy and local viewing

Never record password fields, including their targets or interactions. Mask typed values at capture unless the field has data-replay-safe. The demo quantity field must carry `data-replay-safe` so replay can use the validated typed number (1–99). It is the only opted-in field. Private input stays out of memory buffers, downloads, viewer output and tests. Use approved console error codes and discard raw messages, arguments and stacks. Omit URLs, arbitrary DOM text, cookies and storage contents. Accept numeric or currency expectations for cart values. For checkout status, accept only the catalogued expected message “Cart is empty” and an observed catalogued status or blank.

The browser-only viewer opens a local report of up to 1 MiB, validates its version, shape, field types, ranges and catalog IDs, and rejects malformed or unsupported files with a reason. Display environment, switch settings, ordered steps, masked edits, errors and the observed/expected pair. Render report content as text. Never insert it as HTML.

## Test generation and v1 limits

From a valid report, export a Playwright test that opens the known local demo, resets the fixture while preserving the runner's switch settings, sets the recorded viewport, replays actions in order and asserts the marked output equals the expected string. For a checkout-status expectation, observe console errors and uncaught page errors from before the Checkout click through completion of its handler. Assert both the expected message and zero such errors, even if the message matches. The recorder captures either error source using the same privacy rules. Read quantities as control values and other outputs as visible text. Map approved IDs to fixed locators and serialize data safely. Block generation when a replay step needs a masked value. Verify the same exported test fails at the marked assertion in buggy mode and passes in fixed mode.

V1 supports this single-page demo and its known controls. It cannot replay arbitrary websites, restore an existing user session, recreate network or server state, guarantee the original browser or physical screen, recover private input, or infer what the reporter expected. It provides no backend, automatic report delivery or automatic bug fix.
