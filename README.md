# Bug Replay

[![CI](https://github.com/Srivanitadaka/Bug-replay/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Srivanitadaka/Bug-replay/actions/workflows/ci.yml)

Turn a recorded shop-cart bug into a Playwright test so a developer can reproduce the actions and check the expected result.

A bug report can leave a developer guessing which steps led to the wrong result. This browser-only demo records approved cart actions and lets the reporter mark an expected value.

Live demo · [https://srivanitadaka.github.io/Bug-replay/](https://srivanitadaka.github.io/Bug-replay/). See the [release guide](docs/RELEASE.md) for setup.

## Quick start on Windows

You need Node.js and npm. The installed Vitest version specifies Node `^22.12.0 || ^24.0.0 || >=26.0.0` in its package metadata.

1. Open PowerShell in the repository folder.
2. Install the locked dependencies with `npm.cmd ci`.
3. Install the browser used by the tests with `npx.cmd playwright install chromium`.
4. Start the demo with `npm.cmd run dev` and leave that terminal open.
5. Open [http://127.0.0.1:5173](http://127.0.0.1:5173) in your browser. If Vite prints a different port, use the URL it prints. The test configuration uses port 5173.

If PowerShell says it cannot run `npm.ps1` or `npx.ps1`, use the `npm.cmd` and `npx.cmd` commands shown here.

## Two-minute demo

1. Under **Demo setup**, set B01 to **Buggy** and leave the other switches **Fixed**. Click **Reset cart and start session**.
2. Click **Add Notebook**, change its quantity to 3, then press Tab to commit the edit. The total stays at $10.00.
3. Under **Report a bug**, choose **Cart total** in **Mark expected result**. Enter `$30.00` in **Expected value**, then click **Report bug** to download the JSON report.
4. Under **View a bug report**, use **Open report JSON** to select the downloaded file. Click **Export Playwright test**. Save or copy the downloaded `bug-replay.spec.ts` into `tests/e2e/` in this repository.
5. In a second PowerShell terminal at the repository root, run the commands below. The first run uses the recorded B01 switch and should fail at the total assertion. The second uses Fixed mode and should pass.

```powershell
npm.cmd run test:e2e -- bug-replay.spec.ts
$env:BUG_REPLAY_MODE = 'fixed'
npm.cmd run test:e2e -- bug-replay.spec.ts
Remove-Item Env:BUG_REPLAY_MODE
```

The Playwright configuration opens the local demo or reuses the running server on port 5173.

## Demo bug results

The [test report](docs/TEST_REPORT.md) records separate runs of the same exported tests in Buggy and Fixed modes.

| Case | Buggy result | Fixed result |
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

## Privacy

- Password fields and their interactions are never recorded. Typed values are masked unless a field has `data-replay-safe`. Only the demo quantity field opts in, and only valid quantities from 1 to 99 are captured.
- Private typed values stay out of the recording, downloads, viewer and generated tests. A masked edit blocks test export.
- Error recording keeps approved codes and action positions. Raw messages, arguments and stacks are discarded. URLs, arbitrary page text, cookies and storage contents are omitted.
- Expectations are restricted to cart numbers or currency and the predefined checkout status. Reports are opened locally and displayed as text.

## Tests and review

Run `npm.cmd test` for unit tests, `npm.cmd run test:e2e` for browser tests and `npm.cmd run build` for the TypeScript and Vite build.

The [test report](docs/TEST_REPORT.md) records 18 unit tests, 28 browser tests, a passing build and the ten-case export check. The later [review](docs/REVIEW.md) records three fixes with regression tests, one deferred low-severity selector finding, and a passing build with 18 unit and 32 browser tests.

## Known limitations

- Version 1 supports this local, single-page cart and its known controls. It cannot replay arbitrary sites, restore a user session or recreate network or server state.
- Replay sets the viewport. It cannot guarantee the original browser or physical screen.
- The viewer accepts v1 JSON files up to 1 MiB. Private input cannot be recovered, and the reporter must supply the expected result.
- There is no backend, automatic report delivery or automatic bug fix. Browser verification in the test report used Chromium.

## Codex by stage

The [evidence log](docs/EVIDENCE.md) records Codex work and the models and effort used. Understand produced the problem statement, and Plan produced the spec and ordered tasks. Build implemented the demo, recorder, viewer and test exporter. Test added edge-case coverage, Review recorded and fixed findings, and Document prepared this README.
