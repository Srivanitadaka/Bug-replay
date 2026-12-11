# Bug Replay

Goal: turn a browser bug report into a Playwright test.

## Stack
TypeScript, Vite, Vitest, Playwright. Browser only, no backend.

## Commands
- npm run dev
- npm test
- npm run test:e2e
- npm run build

## Rules
- Do one task from docs/tasks.md at a time.
- Add or update tests with every change.
- Run tests before saying a task is done.
- Mask typed values unless the field has data-replay-safe.
- Never record password fields.
- Never insert report content as HTML.
- Ask before adding a dependency.
- Do not weaken a test to make it pass.
