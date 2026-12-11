# Bug Replay problem statement

**Stage:** Understand

## Problem

A user reports that a web page is broken, but the developer cannot reproduce the behavior. There is no documented incident to cite.

## Demo example

In a shop cart demo, the user changes an item quantity. The cart total should update to reflect the new quantity, but the displayed total stays wrong.

## Assumptions to validate

- The order of actions, entered values, page state, browser, and screen size may affect whether a bug can be reproduced.
- Bug reports often omit exact steps, the expected result, browser details, and error messages.
- The intended users are solo developers and small teams. Check with real users whether, without a recording, they guess the steps and ask the reporter follow-up questions.

## Version 1 scope

Version 1 records the browser, screen size, actions, and console errors. The reporter only needs to mark the expected value and click **Report bug**.

## Criteria for a reliable test

- Repeat the recorded actions in order.
- Check the expected result.
- Fail while the bug exists and pass after the fix.
- Exclude passwords and other private typed values.
