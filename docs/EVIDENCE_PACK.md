# Build with Codex evidence pack

Bug Replay turns a local shop-cart bug report into a Playwright regression test. The [evidence log](EVIDENCE.md) records the eight lifecycle stages.

## Lifecycle stages

| Stage | Pull request | Artifact files | Model | Effort | Recorded reason | Outcome |
|---|---|---|---|---|---|---|
| Understand | PR #1 | [Problem statement](problem.md) | GPT-6.2 Sol | Medium | Writing task with some judgement. | Created the problem statement and labelled its assumptions. |
| Plan | PR #2 | [v1 spec](spec.md), [ordered tasks](tasks.md) | GPT-6.2 Astra | Light | Stronger model for design decisions that affect later work. | Defined v1 and produced ordered tasks with completion checks. |
| Build | PR #3 | [Demo and recorder](../src/main.ts), [fixture catalog](../src/fixture.ts), [report validator](../src/report.ts), [report form](../src/report-form.ts), [viewer](../src/report-viewer.ts), [test generator](../src/test-generator.ts), [browser tests](../tests/e2e/) | GPT-6.2 Sol | Medium | Wire up the browser-only app and test runners and verify the switches, recording, privacy, and generated replays. | Implemented ten switchable cases and the report-to-test flow. All ten exported tests failed their intended assertion in Buggy mode and passed in Fixed mode. The export check found no synthetic private values. The build and 42 tests passed at the end of Build. |
| Test | PR #4 | [Test report](TEST_REPORT.md), [viewer](../src/report-viewer.ts), [viewer browser tests](../tests/e2e/report-viewer.spec.ts) | GPT-6.2 Sol | Medium | Check malformed and oversized files, masked edits, quoted markup, and empty actions. | Fixed oversized import and covered the 1 MiB boundary. The build, 18 unit tests, and 28 Chromium tests passed. Separate runs reproduced all ten expected Buggy failures and Fixed passes. |
| Review | PR #5 | [Review findings](REVIEW.md), [demo handler](../src/main.ts), [report form](../src/report-form.ts), [viewer](../src/report-viewer.ts), [download helper](../src/download.ts), [browser tests](../tests/e2e/) | GPT-6.2 Sol | Medium | Check privacy, generated tests, selectors, and failure handling. | Fixed one High privacy issue and two Medium issues involving report size and download setup. Deferred one Low selector finding. The build, 18 unit tests, and 32 browser tests passed. |
| Document | PR #6 | [README](../README.md) | GPT-6 Luna | High | Focused writing from existing docs, with Luna chosen for cost efficiency. | Rewrote the README with setup, a demo walkthrough, results, privacy rules, and limitations. |
| Ship | PR #7 | [Vite config](../vite.config.mjs), [Pages workflow](../.github/workflows/pages.yml), [production smoke test](../tests/pages/production.spec.ts), [release guide](RELEASE.md) | GPT-6.2 Sol | Medium | Configure Pages deployment and verify the production subpath. | Added the workflow and documented v0.1.0. The production build and Chromium subpath smoke test passed. |
| Automate | PR #8 | [CI workflow](../.github/workflows/ci.yml), [replay-test skill](../.agents/skills/replay-test/SKILL.md), [README](../README.md), [release guide](RELEASE.md) | GPT-6.2 Sol | Medium | Automate test checks and document repeatable replay verification. | Added CI, its README badge, the replay skill, and the confirmed demo URL. CI passed on PR #8 in 33 seconds. The build, unit tests, browser tests, and production subpath test ran on GitHub. |

## Models and effort used

| Model | Effort | Stages recorded |
|---|---|---|
| GPT-6.2 Sol | Medium | Understand, Build, Test, Review, Ship, Automate |
| GPT-6.2 Astra | Light | Plan |
| GPT-6 Luna | High | Document |

## Codex capabilities

- **Repository instructions.** The repo defines its stack, test commands, dependency approval rules, and privacy requirements in [AGENTS.md](../AGENTS.md).
- **Repo skill.** The [replay-test skill](../.agents/skills/replay-test/SKILL.md) guides Codex through JSON validation, privacy checks, Playwright export, and verifying the same test in Buggy and Fixed modes.
- **Sandboxed test runs.** The [test report](TEST_REPORT.md) and [review](REVIEW.md) record unit, browser, and build results. Codex ran the build and tests in its Windows sandbox. The dev server sometimes needed manual cleanup after browser tests. The Playwright browser download timed out in my own PowerShell, so I relied on the Codex sandbox and GitHub CI for test runs.
- **CI.** The [CI workflow](../.github/workflows/ci.yml) runs on pull requests and pushes to `main`. It installs dependencies and Chromium, builds the app, and runs unit, browser, and Pages production smoke tests.

## Demo and release

- [Live demo](https://srivanitadaka.github.io/Bug-replay/)
- [GitHub Releases](https://github.com/Srivanitadaka/Bug-replay/releases) and [v0.1.0 release notes](RELEASE.md). [Published v0.1.0 release](https://github.com/Srivanitadaka/Bug-replay/releases/tag/v0.1.0).
