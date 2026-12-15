# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: read this first. It describes the whole product as it stands today (the problem, requirements and design), and it's the authority on behaviour and look.
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far
- `docs/REVIEW.md`: how changes are reviewed
- `docs/git_fork_steps.md`: the git steps to push a branch to the fork and run CI

Update `docs/STATUS.md` when you finish a piece of work

## Changes

- Each change has its own branch, and a folder `docs/changes/<branch name>/` with its `intent.md` (why, and what it must achieve) and `plan.md` (how it's built).
- Read only the current change's folder, the one named after the branch you're on. The other folders are the history of past changes; don't read them unless asked.
- A change updates `docs/spec.md` at Design, so it describes the product as it will be once the change is merged.
- At Deploy, after the review fixes and before the merge, follow `docs/IMPROVE.md`.

## Testing

- `npm run check` runs every check: Prettier, ESLint, ruff format, ruff check, ty, gitleaks (history and working folder), then every suite of `npm test`. It runs them all even when one fails, prints a summary, and exits with 1 if any failed. The rules are in `docs/STANDARDS.md`, and the tools in `docs/coding/coding_applicability.md` section 2.
- Run `npm run check` before you call a piece of work finished, and only call it finished when it passes. Fix failures at their cause; don't skip, delete or loosen a test, or weaken, switch off or ignore a rule, to get it passing. If a rule doesn't suit, ask the owner first.
- `npm run check:quick` is the same without the end-to-end tests, for quick feedback while working. `npm run format` fixes the formatting. `npm run audit` scans the dependencies for known vulnerabilities; it needs the internet, so it isn't part of `npm run check`.
- `npm test` runs every suite: the TypeScript type check (frontend and end-to-end tests), the start-script tests (Node), backend (pytest) and frontend (Vitest), each with its coverage floor, and end-to-end (Playwright in Chrome).
- One check or suite on its own: `npm run check:prettier`, `check:eslint`, `check:ruff-format`, `check:ruff`, `check:ty`, `check:secrets-history`, `check:secrets-folder`, `test:types`, `test:scripts`, `test:backend`, `test:frontend` or `test:e2e`. To run a single backend test without the coverage floor, add `--no-cov` to pytest.
- The end-to-end tests start their own servers on ports 8100 and 5180 with their own database, so they don't touch a running copy of the app.

## Hooks

The hooks run the checks for you and feed failures back. Their logic is in `scripts/hooks/`.

- **Pre-commit (lefthook, `lefthook.yml`):** formats the staged files, then runs `npm run check`'s lint and type scripts, then gitleaks on the staged changes. It runs no tests. npm install sets it up. If it refuses a commit, fix the cause and commit again.
- **End of turn (`.claude/settings.json`):** when you finish a turn after changing something, it runs `npm run check:quick` and sends any failure back to you once. Fix it at its cause, as with any failing check, and run `npm run check:quick` to confirm; don't stop with it still failing.
- **`.env` guard (`.claude/settings.json`):** blocks reading or writing these with the file tools or the shell. Commands that only name the file, such as `ls .env`, are allowed.
  - `.env` and `.env.*` files (not `.env.example`). The person edits them by hand.
  - Private keys: `*.pem` and `*.key`.
  - The person's own data: `data/accountable.db`, and the `data` folder as a whole. To look into a problem, use test data or `data/e2e.db`, or ask the person to run the query. Never run `npm run seed` without asking: it replaces all their data.
- **CI (`.github/workflows/ci.yml`):** on every push to any branch, GitHub scans for secrets first, then runs `npm run check`, installing exactly what the lock files say (`npm ci`, `uv sync --locked`). If CI fails, find the root cause and fix it on the branch; don't skip or weaken a check. `scripts/tests/workflows.test.mjs` guards the security settings of every workflow: actions pinned to a commit SHA, a read-only token, and no secrets. Keep them when you change or add one.
- **Security scans (`.github/workflows/security.yml`):** on every push and weekly, GitHub runs `npm run audit` and CodeQL. A vulnerable package fails the run: update it, and don't ignore the finding without asking the owner. A high or critical CodeQL finding fails it too. The log names only the kind of finding, so ask the owner for the file and line from the fork's Security tab, and fix it at its cause. Dismissing it there doesn't turn the run green.
- Never skip the hooks with `--no-verify` (MS-03 in `docs/STANDARDS.md`). CI repeats every check, so a skipped hook is still caught.

# Preferences

- Keep communication down-to-earth; avoid overly profound language, avoid "It's not X it's Y" constructs
- With UI, avoid overuse of gradients, avoid thing borders on one edge
- Identify root cause before fixing issues. Prove with evidence, then fix.
- Use 'uv' as Python package manager. Always, 'uv run xxx' never 'python xxx', always 'uv add xxx' never 'pip install xxx'.
- Never use emojis in code or in print statement or logging
- Keep README.md concise.
