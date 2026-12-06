# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: **read this first** — the whole product specification as it stands today
- `docs/TECH_STACK.md`: the stack
- `docs/STANDARDS.md`: coding standards for all code in this repository
- `docs/STATUS.md`: what's done so far
- `docs/changes/<branch name>/`: each change has its own folder with `intent.md` and `plan.md`. Only read the current change's folder; do not read other change folders.

## Testing & Checks

- Run `npm run check` to execute all checks and fail if any fails: frontend formatting (`prettier --check`), ESLint (recommended TypeScript, React Hooks, accessibility, max complexity `15`), frontend type check (`tsc --noEmit`), backend formatting and linting (`ruff format --check`, `ruff check` with `C901` max complexity `15`), backend type check (`ty check`), secret scanning (`gitleaks --redact`, allowing only git-ignored `.env`), backend and frontend unit tests (`>=80%` coverage), and Playwright end-to-end tests.
- Run `npm run check:quick` to run all checks without the end-to-end tests.
- Run `npm run format` to format frontend and backend files (`docs/` is excluded).
- Run `npm test` to execute all backend unit tests (`uv run pytest`), frontend unit tests (`vitest run`), and Playwright end-to-end tests (`npx playwright test -c e2e/playwright.config.ts`). It exits non-zero if any test fails.

Update `docs/STATUS.md` when you finish a piece of work
Follow `docs/IMPROVE.md` at Deploy, after the review fixes and before the merge.
