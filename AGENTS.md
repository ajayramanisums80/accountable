# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/intent.md`: what we're building
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far

Update `docs/STATUS.md` when you finish a piece of work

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
