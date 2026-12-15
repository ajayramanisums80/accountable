# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: read this first. It describes the whole product as it stands today (the problem, requirements and design), and it's the authority on behaviour and look.
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far
- `docs/REVIEW.md`: how changes are reviewed

Update `docs/STATUS.md` when you finish a piece of work

## Changes

- Each change has its own branch, and a folder `docs/changes/<branch name>/` with its `intent.md` (why, and what it must achieve) and `plan.md` (how it's built).
- Read only the current change's folder, the one named after the branch you're on. The other folders are the history of past changes; don't read them unless asked.
- A change updates `docs/spec.md` at Design, so it describes the product as it will be once the change is merged.

## Testing

- `npm test` runs every suite: the TypeScript type check (frontend and end-to-end tests), the start-script tests (Node), backend (pytest), frontend (Vitest) and end-to-end (Playwright in Chrome). It runs them all even when one fails, prints a summary, and exits with 1 if any test failed.
- Run `npm test` before you call a piece of work finished, and only call it finished when it passes. Fix failures at their cause; don't skip, delete or loosen a test to get it passing.
- One suite on its own: `npm run test:types`, `test:scripts`, `test:backend`, `test:frontend` or `test:e2e`.
- The end-to-end tests start their own servers on ports 8100 and 5180 with their own database, so they don't touch a running copy of the app.

# Preferences

- Keep communication down-to-earth; avoid overly profound language, avoid "It's not X it's Y" constructs
- With UI, avoid overuse of gradients, avoid thing borders on one edge
- Identify root cause before fixing issues. Prove with evidence, then fix.
- Use 'uv' as Python package manager. Always, 'uv run xxx' never 'python xxx', always 'uv add xxx' never 'pip install xxx'.
- Never use emojis in code or in print statement or logging
- Keep README.md concise.
