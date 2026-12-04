# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: **read this first** — the whole product specification as it stands today
- `docs/TECH_STACK.md`: the stack
- `docs/STANDARDS.md`: coding standards for all code in this repository
- `docs/STATUS.md`: what's done so far
- `docs/changes/<branch name>/`: each change has its own folder with `intent.md` and `plan.md`. Only read the current change's folder; do not read other change folders.

## Testing

- Run `npm test` to execute all backend unit tests (`uv run pytest`), frontend unit tests (`vitest run`), and Playwright end-to-end tests (`npx playwright test -c e2e/playwright.config.ts`). It exits non-zero if any test fails.

Update `docs/STATUS.md` when you finish a piece of work
