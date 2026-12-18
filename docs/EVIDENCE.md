# Evidence Log

| Date | Stage | Task | Model | Effort | Why | Result | Commit or PR |
|---|---|---|---|---|---|---|---|
| 2026-12-11 | Understand | Write problem statement | GPT-6.2 Sol | Medium | Writing task with some judgement | docs/problem.md created, assumptions labelled | PR #1 |
| 2026-12-11 | Plan | Write spec and tasks | GPT-6.2 Astra | Light | Stronger model for design decisions that affect later work | Created v1 spec and ordered tasks with checks | PR #2 |
| 2026-12-11 | Build | Set up browser-only app and test runners | GPT-6.2 Sol | Medium | Wire up the app, build, and test runners | Fixture page loads, build and both smoke tests passed | PR #3 |
| 2026-12-11 | Build | Build the fixed cart fixture | GPT-6.2 Sol | Medium | Implement the cart and verify its browser behavior | Cart and Checkout checks passed, all six tests and build passed | PR #3 |
| 2026-12-11 | Build | Add independent bug switches and session reset | GPT-6.2 Sol | Medium | Add demo session controls and verify the mode lock | Reset and mode checks passed, all eight tests and build passed | PR #3 |
| 2026-12-11 | Build | Implement B01–B03 | GPT-6.2 Sol | Medium | Implement and verify three switchable cart bugs | All three cases verified in both modes, all eleven tests and build passed | PR #3 |
| 2026-12-11 | Build | Implement B04–B06 | GPT-6.2 Sol | Medium | Verify switchable badge and removal bugs | All three cases verified in both modes, all fourteen tests and build passed | PR #3 |
| 2026-12-11 | Build | Implement B07–B10 | GPT-6.2 Sol | Medium | Verify switchable line amount, quantity, and checkout bugs | All four cases verified in both modes, all eighteen tests and build passed | PR #3 |
| 2026-12-11 | Build | Define the v1 report validator and fixture catalog | GPT-6.2 Sol | Medium | Validate report data against the demo catalog | Validator checks passed, favicon served, all 34 tests and build passed | PR #3 |
| 2026-12-11 | Build | Capture environment and ordered cart actions | GPT-6.2 Sol | Medium | Verify the session trace and reset behavior | Environment, action order, typed quantity, and reset verified, all 35 tests and build passed | PR #3 |
| 2026-12-12 | Build | Apply capture-time privacy rules and record console error codes | GPT-6.2 Sol | Medium | Verify capture with synthetic private values and browser errors | Privacy checks, all 36 tests, and build passed | PR #3 |
| 2026-12-12 | Build | Add expectation marking and Report bug download | GPT-6.2 Sol | Medium | Verify marked values and local report export | Total and blank checkout reports validated, all 38 tests and build passed | PR #3 |
| 2026-12-12 | Build | Add the local JSON viewer | GPT-6.2 Sol | Medium | Verify report loading, validation and plain-text display | Viewer checks, all 40 tests, and build passed | PR #3 |
| 2026-12-12 | Build | Export a Playwright test from the viewer | GPT-6.2 Sol | Medium | Verify the same generated tests in both modes | B01 and B10 failed as expected in recorded mode and passed in fixed mode, masked export blocked, all 41 tests and build passed | PR #3 |
| 2026-12-16 | Build | Verify the full demo matrix | GPT-6.2 Sol | Medium | Check generated replays and privacy end to end | 10 expected assertion failures in Buggy mode, 10 passes in Fixed mode, no synthetic private values in exports, all 42 tests and build passed | PR #3 |
| 2026-12-17 | Test | Cover report import and Playwright export edge cases | GPT-6.2 Sol | Medium | Check malformed and oversized files, masked edits, quoted markup, and empty actions | Fixed oversized import, 46 suite tests and build passed, all 10 exported tests failed as expected in Buggy mode and passed in Fixed mode | PR #4 |
| 2026-12-17 | Review | Review main against the Bug Replay spec | GPT-6.2 Sol | Medium | Check privacy, generated tests, selectors, and failure handling | Fixed one High and two Medium findings, recorded one Low finding, all 50 tests and build passed | PR #5 |
| 2026-12-17 | Document | Document stage | GPT-6 Luna | High | Focused writing task from existing docs; Luna is cost-efficient | Rewrote README with setup, demo, results, privacy and limitations | PR #6 |
| 2026-12-18 | Ship | Prepare GitHub Pages and v0.1.0 release | GPT-6.2 Sol | Medium | Configure Pages deployment and verify the production subpath | Added the Pages workflow and release guide. Build and Chromium subpath smoke test passed. | PR #7 |
| 2026-12-18 | Automate | Add CI and a replay-test skill | GPT-6.2 Sol | Medium | Automate test checks and document repeatable replay verification | Added CI, its badge, the replay skill and the confirmed demo URL | PR #8 |
