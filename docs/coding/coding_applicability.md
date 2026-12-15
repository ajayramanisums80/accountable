# Coding applicability: Accountable

Which rules in `docs/standards/coding_standards.md` apply to Accountable, which tools meet them, and Accountable's own rules. The layout follows Appendix A of the catalog.

| | |
|---|---|
| Catalog version checked against | 1.0.0 |
| Last validated | 2026-12-15, on branch `harness`, after CI and its security scans were added (harness practice 4, steps 4b and 4c) |
| Validated by | [Owner] (drafted by the coding agent, for the owner's review) |
| Next validation | At the Design stage of each change |

## 1. Project profile

| Item | Accountable |
|---|---|
| Languages and frameworks | TypeScript with React 19 and Vite (frontend); Python 3.12 with FastAPI, SQLAlchemy Core and Pydantic (backend); Node scripts (`scripts/`) |
| Package managers | npm, with `package-lock.json`; uv, with `uv.lock` |
| Check command, quick check, format command | `npm run check` (every check, then every suite of `npm test`), `npm run check:quick` (the same without the end-to-end tests), `npm run format`. `npm run audit` scans the dependencies, outside the check. |
| Code structure defined in | `docs/spec.md` 2.4, "Code structure" |
| Complexity limit, file size limit, coverage target | 15 per function; about 400 lines per file; coverage floors that only rise, with 80% as the goal (`docs/STANDARDS.md` section 4, decision 1): backend 95%, counting branches; frontend 46% of statements, 44% of branches, 41% of functions and 47% of lines, the figures measured on 2026-12-15 |

## 2. Tools for each check

Added in harness practice 3. Each check is a script in `package.json`, so it can also run on its own. `npm run check` runs them all, even when one fails, then prints a summary (`scripts/check.mjs`).

| Check | Frontend, end-to-end tests and Node scripts | Backend (Python) | Script |
|---|---|---|---|
| Format | Prettier, 120 wide (`.prettierrc.json`; `.prettierignore` leaves out docs and course material) | ruff format, 120 wide (`pyproject.toml`) | `check:prettier`, `check:ruff-format`; `npm run format` fixes both |
| Lint | ESLint with the recommended JavaScript, TypeScript (typescript-eslint), React Hooks (with the React Compiler rules) and `jsx-a11y` rules, plus `react/no-danger`, `no-eval`, `no-implied-eval` and `no-new-func`. Warnings fail the check too (`--max-warnings 0`). Rules in `tools/eslint/eslint.config.js`. | ruff check: ruff's default rules, plus `S` (bandit) and `C90`. `assert` (S101) is allowed in `backend/tests/` only. | `check:eslint`, `check:ruff` |
| Complexity 15 | ESLint `complexity` | ruff `C901`, `max-complexity = 15` | in the lint scripts |
| Types | tsc, run once, as `npm test`'s first suite | ty | `test:types`, `check:ty` |
| Tests | Vitest; Playwright for end to end | pytest | `test:frontend`, `test:e2e`, `test:backend` |
| Coverage | Vitest's v8 coverage. The floors are in `frontend/vite.config.ts`. It measures `frontend/src/` and `allowedHosts.ts`, without test files and test helpers, and without `main.tsx` (CEXC-02). | pytest-cov, counting branches. The floor is `fail_under = 95` in `pyproject.toml`. It measures the app code, not `backend/tests/`. | in `test:frontend` and `test:backend` |
| Secret scan | gitleaks over the git history (`gitleaks git`) and the working folder, ignored files included (`gitleaks dir`). `.gitleaks.toml` allows only the git-ignored `.env`, by path. | (same) | `check:secrets-history`, `check:secrets-folder` |
| Dependency scan (not in the check) | `npm audit --audit-level=high`, for the root and for `tools/eslint` | pip-audit, locked in `uv.lock` | `npm run audit`; in CI on every push and weekly (`.github/workflows/security.yml`) |
| Pre-commit hook (lefthook) | Formats the staged files with Prettier, then runs ESLint and tsc through the same scripts as `npm run check`, then gitleaks on the staged changes. No tests. | ruff format on the staged backend files, then ruff check and ty through the same scripts as `npm run check` | `lefthook.yml`, `scripts/hooks/pre-commit.mjs`; `hook:format-staged`, `check:secrets-staged` |
| End-of-turn hook (Claude Code `Stop`) | Runs `npm run check:quick` when the agent finishes a turn and the folder changed since the last pass. Sends the failing steps back once. | (same) | `scripts/hooks/end-of-turn.mjs`, in `.claude/settings.json` |
| CI (GitHub Actions) | On every push to any branch: gitleaks over the history and the folder first, then `npm run check`, installing exactly what the lock files say (`npm ci` for the root and `tools/eslint`). Chrome is the one already on the runner. On failure it uploads the Playwright report. | `uv sync --locked` | `.github/workflows/ci.yml`; its settings are tested by `scripts/tests/ci.test.mjs` and `workflows.test.mjs` |
| SAST (CI only) | CodeQL, `security-extended` queries, on the TypeScript and JavaScript and on the workflow files. Reports to the Security tab, and fails the run on high and critical (`scripts/codeql-gate.mjs`). | CodeQL, the same queries | `.github/workflows/security.yml`; tested by `scripts/tests/security-scans.test.mjs` and `codeql-gate.test.mjs` |

Notes on the tools:
- **ESLint has its own install in `tools/eslint/`,** with its own `package.json`, lock file and TypeScript 6. The project type checks with TypeScript 7, which has no JavaScript API, and typescript-eslint 8 needs one (it supports TypeScript up to 6.0). As an npm workspace, its packages were hoisted to the root and found TypeScript 7, so it's a separate install. `scripts/install-if-needed.mjs` installs it with the others. When typescript-eslint supports TypeScript 7, it can move back into the root.
- **ESLint is version 9,** because `eslint-plugin-react` and `eslint-plugin-jsx-a11y` support up to 9. npm warns that 9 is out of support. Move to 10 when both plugins support it.
- **gitleaks is installed on its own,** as a program (for example `brew install gitleaks`), not through npm or uv. `docs/STATUS.md` lists it with the other prerequisites.
- **The hooks** (practice 4) are Node scripts in `scripts/hooks/`, with tests in `scripts/tests/`, so `npm run check` lints and tests them too. npm installs the git hook through the `prepare` script (`lefthook install`). The pre-commit hook formats the staged copy of each file, so the unstaged lines of a partly staged file stay out of the commit; lefthook also sets unstaged changes aside while it runs. Its lint and type checks look at the files on disk, which is a known limit: unstaged changes can fail them. CI checks what's committed.
- **CI** (practice 4, step 4b) runs on `ubuntu-24.04` with Node from `.nvmrc` and the latest uv. Every action is pinned to a commit SHA, gitleaks is pinned to the version used on the machines (8.30.1) and checked against its release checksum, and the token can only read. When the `CI` variable is set, `scripts/install-if-needed.mjs` runs `npm ci` and `uv sync --locked`, so a lock file out of step with `package.json` or `pyproject.toml` fails the run; on a person's machine it still runs `npm install` and `uv sync`. In CI, Playwright also writes an HTML report.
- **Run times on 2026-12-15:** `npm run check` about 65 seconds, 49 of them the end-to-end tests; `npm run check:quick` about 16 seconds; `npm run audit` about 4 seconds once pip-audit is cached; the pre-commit hook about 3 to 4 seconds; the end-of-turn hook about 17 seconds when the folder changed, and under a tenth of a second when it didn't; `CI=true npm run check` in a clean copy, installs included, 94 seconds on this machine. The first run on GitHub: "CI" 3 minutes 28 seconds, "Security scans" 1 minute 11 seconds.

## 3. Rules

Status:
- **Met:** in place, with evidence.
- **Gap:** applies but isn't in place. Tracked in section 5.
- **To check:** applies, but hasn't been checked against the code yet.
- **Later:** applies when the trigger happens.
- **N/A:** doesn't apply, with the reason.

### 3.1 General

| Rule | Status | How it's met in Accountable | Evidence | Trigger or gap |
|---|---|---|---|---|
| CS-GEN-01 | To check | Names follow the domain (deals, stages, follow-ups) in what's been read so far | | CGAP-04 |
| CS-GEN-02 | Met | The complexity limit (CS-GEN-03) keeps functions small. One purpose per function is checked in review. | `npm run check` (`check:eslint`, `check:ruff`); `docs/REVIEW.md` | |
| CS-GEN-03 | Met | ESLint `complexity` and ruff `C901`, both at 15. On the first run, three functions were over: `ContactFields` (22), `DealFields` (21) and `api()` (21). Each was split, with no ignore comments. | `check:eslint`, `check:ruff` | |
| CS-GEN-04 | To check | | | CGAP-04 |
| CS-GEN-05 | To check | Unused imports, variables and functions are found by ESLint (`no-unused-vars`), tsc (`noUnusedLocals`, `noUnusedParameters`) and ruff (`F401`, `F841`). Commented-out code not yet searched for. | `check:eslint`, `test:types`, `check:ruff` | CGAP-04 |
| CS-GEN-06 | Met | Spec 2.4: no extra layers, no service or repository classes, no base classes, no generic create, edit and delete helpers | `docs/spec.md` 2.4 | |
| CS-GEN-07 | To check | | | CGAP-04 |
| CS-GEN-08 | Met | Settings are read in one place, `backend/config.py`, and checked at start | `backend/config.py`; `backend/tests/test_app.py` settings tests | |
| CS-GEN-09 | Met | Unexpected errors reach one handler, which logs them and answers in the error format. ruff's `BLE001` refuses any other catch-all that doesn't log. | `backend/tests/test_app.py`: `test_an_unexpected_error_answers_in_the_error_format`; `check:ruff` | |
| CS-GEN-10 | Met | `AGENTS.md` asks for the root cause, proven with evidence, before a fix | `AGENTS.md` Preferences | |
| CS-GEN-11 | Met | The review flags code `spec.md` doesn't describe | `docs/REVIEW.md` | |
| CS-GEN-12 | Met | Spec 2.1 lists each library and what it's for | `docs/spec.md` 2.1 | |

### 3.2 Structure

| Rule | Status | How it's met in Accountable | Evidence | Trigger or gap |
|---|---|---|---|---|
| CS-STR-01 | Met | One module or folder per feature in `backend/`, and one folder per feature in `frontend/src/features/` | `docs/spec.md` 2.4 | |
| CS-STR-02 | Met | Backend features read each other's data through the tables in `db.py`, not by importing each other. The frontend may use another feature's pieces directly, as spec 2.4 allows. | `backend/tests/test_activities.py`: `test_activities_imports_no_other_feature` | |
| CS-STR-03 | Met | Every rule in spec 1.3 runs in the backend | Backend rule tests | |
| CS-STR-04 | Met | `backend/clock.py` is the only reader of the system time, and tests replace it | `backend/clock.py`; tests with a fixed today | |
| CS-STR-05 | Met | SQLAlchemy Core, with nothing SQLite-only | `backend/tests/test_db.py`: `test_every_table_compiles_for_postgres` | |
| CS-STR-06 | Met | `backend/deals.py` became `backend/deals/` when it passed 400 lines. There's no test for the size limit. | `backend/deals/` | |

### 3.3 Tests

| Rule | Status | How it's met in Accountable | Evidence | Trigger or gap |
|---|---|---|---|---|
| CS-TST-01 | Met | Review fixes came with tests that failed before the fix | `docs/STATUS.md`, the code review entries | |
| CS-TST-02 | To check | Existing tests not yet reviewed for brittleness | | CGAP-04 |
| CS-TST-03 | Met | `AGENTS.md` forbids skipping or loosening tests. Vitest and Playwright refuse a test left with `.only`. | `AGENTS.md` Testing; Vitest and Playwright settings | |
| CS-TST-04 | Met | Floors in the test tools' config, enforced on every run of `npm test`. Backend: 96% of the app code counting branches (97% of lines), floor 95%. Frontend: 47.2% of statements, 44.5% of branches, 42.0% of functions and 47.2% of lines; under 80%, so the floors are the measured figures cut to whole percents (46, 44, 41, 47). Raise them as tests for real logic are added (pages, the board, the forms' API calls). | `pyproject.toml` `[tool.coverage]`; `frontend/vite.config.ts` `coverage.thresholds` | Goal 80% |
| CS-TST-05 | Met | End-to-end tests use ports 8100 and 5180 with their own database. Time is fixed through the clock. The sample data uses a fixed random seed. | `playwright.config.ts`; `docs/spec.md` 1.6 and 2.7 | |
| CS-TST-06 | Met | Frontend tests sit next to their files. Backend tests are in `backend/tests/`, one file per feature. End-to-end tests are in `e2e/`. | | |
| CS-TST-07 | Met | Playwright tests in Chrome cover each section, and fail on any console error | `e2e/` | |
| CS-TST-08 | Met | Test names say what they prove | for example `test_changes_from_another_website_are_refused` | |

### 3.4 Checks

| Rule | Status | How it's met in Accountable | Evidence | Trigger or gap |
|---|---|---|---|---|
| CS-CHK-01 | Met | `npm run check` runs format, lint with complexity, types, the secret scan, and every test suite with coverage, even when one fails, then prints a summary and exits with 1 if any failed | `scripts/check.mjs`; `scripts/tests/check.test.mjs` | |
| CS-CHK-02 | Met | `npm run check:quick` is the same without the end-to-end tests; `npm run format` runs Prettier and ruff format | `package.json`; `scripts/tests/check.test.mjs` | |
| CS-CHK-03 | Met | `AGENTS.md` says to fix failures at their cause, never loosening a test or a rule. Section 6 of this file and section 5 of the security file record exceptions. When ty was added, the 14 `# type: ignore` comments in the backend were removed by fixing the types. The code has one ignore comment, the approved `noqa: S311` (SEXC-01). | `AGENTS.md` Testing | |
| CS-CHK-04 | Met | `AGENTS.md`: run `npm run check` before calling work finished | `AGENTS.md` Testing | |
| CS-CHK-05 | Met | The pre-commit hook runs `npm run check`'s own lint and type scripts, plus formatting and a staged secret scan; the end-of-turn hook runs `npm run check:quick`. A test checks that the hook uses the check's scripts. CI (`.github/workflows/ci.yml`) repeats every check on each push, because hooks can be skipped. First green run on GitHub: 2026-12-15, commit `4f5cd4b`. | `lefthook.yml`; `.github/workflows/ci.yml`; `scripts/tests/pre-commit.test.mjs`; `scripts/tests/end-of-turn.test.mjs`; `scripts/tests/ci.test.mjs` | |

### 3.5 TypeScript, React and Python

| Rule | Status | How it's met in Accountable | Evidence | Trigger or gap |
|---|---|---|---|---|
| CS-TS-01, CS-TS-02 | Met | Prettier formats the TypeScript, JavaScript, CSS, JSON and HTML. ESLint passes with the recommended TypeScript rules. | `check:prettier`, `check:eslint` | |
| CS-TS-03 | Met | `strict` is on in both tsconfig files, and `npm run test:types` checks the frontend and the end-to-end tests | `tsconfig.json`, `frontend/tsconfig.json` | |
| CS-TS-04 | Met | ESLint's `no-explicit-any`. Its first run found one `any` the earlier search missed, in `DataTable`'s type parameter, now `object`. | `check:eslint` | |
| CS-TS-05 | Met | `lib/` formats dates and money with `Intl` set to `en-US`, and money always shows `$` | `frontend/src/lib/format.test.ts`, `money.test.ts` | |
| CS-UI-01 | Met | The React Hooks rules pass, with the React Compiler rules. Their first run found the board copying its data into state in an effect (now the drag order exists only during a drag), and a test component writing to an outer variable while rendering (now it shows the value on screen). | `check:eslint` | |
| CS-UI-02 | Gap | Six files outside the tokens still have hex colours: `Badge.tsx`, `stages.ts`, `global.css`, `WonLostChart.tsx`, `Funnel.tsx` and `HeroPanel.tsx` | `frontend/src/styles/tokens.css` | CGAP-03 |
| CS-UI-03 | Met | Focus rings, labels and keyboard moves on the board are in place (spec 2.5, end-to-end tests). The `jsx-a11y` rules pass. They found that the board's card listened for clicks and keys as an `article`; it's now a `div` with the `button` role that dnd-kit already gave it. | `e2e/pipeline.spec.ts` keyboard test; `check:eslint` | |
| CS-UI-04 | Met | Components show what the API returns. The board works figures out ahead of the server's answer, then takes the server's answer. | `docs/spec.md` 2.4 | |
| CS-PY-01 | Met | ruff format and ruff check pass | `check:ruff-format`, `check:ruff` | |
| CS-PY-02 | Met | ty passes. Its first run had 41 findings. Most were request models declared with function calls as types and `None` defaults on required fields; they now use `Annotated[type, rule]`, with a shared `FormIn` base (`backend/validation.py`) so a missing field still gets its own message. The rest: new record ids read with `RETURNING`, rows read with `.one()`, and tests validating raw input with `model_validate`. | `check:ty` | |
| CS-PY-03 | Met | uv only: `uv add`, `uv run`, with `uv.lock` | `AGENTS.md` Preferences | |
| CS-PY-04 | Met | Pydantic models for every request and response | Backend API tests | |
| Section 8, other languages | N/A | The Node scripts are JavaScript, covered by section 5 | | A new language is added |

## 4. Project rules

Rules only Accountable has, from its spec and `AGENTS.md`.

| ID | Rule | Checked by | Why |
|---|---|---|---|
| PR-CS-01 | `backend/activities.py` owns the timeline. Any feature may call it to write the app's own entries or read last activity, and it imports no other feature. | ST | Spec 2.4: the one allowed link between features, so there are no circular imports. |
| PR-CS-02 | Every table lives in `backend/db.py`. | RV | The whole data model in one place, ready for a migration tool. |
| PR-CS-03 | `frontend/src/components/` holds only generic UI that isn't about one kind of record. | RV | Spec 2.4. |
| PR-CS-04 | No two files have names that differ only by capital letters. | RV | They clash on Mac and Windows file systems (found during the build). |
| PR-CS-05 | The stages, their order, colours and probabilities come from `shared/stages.json`, read by both the backend and the frontend. | TS | One source for both ends. |
| PR-CS-06 | Run Python only with `uv run`, and add packages only with `uv add`. Never `python` or `pip install`. | RV | `AGENTS.md` Preferences. |

## 5. Gaps

**Parked.** On 2026-12-15 the owner parked every gap below. Some will close during the harness work (practices 3 and 4). Before `harness` is merged into `main`, go through the list with the owner: mark what closed, and plan the rest.

| Gap | Rules | What's missing | Plan | Closed |
|---|---|---|---|---|
| CGAP-01 | CS-GEN-02, CS-GEN-03, CS-GEN-05, CS-TST-04, CS-CHK-01, CS-CHK-02, CS-TS-01, CS-TS-02, CS-UI-01, CS-UI-03, CS-PY-01, CS-PY-02 | Prettier, ESLint, ruff, the complexity limit, ty, coverage, `npm run check`, `check:quick` and `format` | Harness practice 3, "add the checks" | 2026-12-15: all added and passing (section 2). The commented-out code part of CS-GEN-05 stays with CGAP-04. |
| CGAP-02 | CS-CHK-05 | No hooks or CI | Harness practice 4 | Closed 2026-12-15: the pre-commit and end-of-turn hooks are in (practice 4a), and CI is in, with its first green run on GitHub (practice 4b). |
| CGAP-03 | CS-UI-02 | Hard-coded colours in six files | With dark mode, which needs every colour in the tokens | |
| CGAP-04 | CS-GEN-01, CS-GEN-04, CS-GEN-05, CS-GEN-07, CS-TST-02 | Not yet checked against the code: names, comments, commented-out code, consistency, brittle tests | One review pass of the code after the checks are in, with findings fixed or listed | |

## 6. Exceptions

Rules in the coding catalog (CS-), Accountable's own rules (PR-CS-) and the working practices in `docs/STANDARDS.md` (MS-) that are deliberately not followed. A **gap** is a rule that should be met and will be. An **exception** is a rule deliberately not followed, with the owner's approval, a reason and a date to review it. An expired exception becomes a gap, or is renewed by the owner.

| Exception | Rule | Where (file or line) | Reason | Approved by | Review by |
|---|---|---|---|---|---|
| CEXC-01 | MS-01 | The `harness` branch | It's a one-off setup of the tooling around the code (docs layout, standards, checks, hooks, CI), done by following `docs/harness_engineering.md` step by step. That document plays the part of its intent and plan, and its security work is recorded in `docs/security/`. So it has no `docs/changes/harness/` folder. | Owner, 2026-12-15 | When `harness` is merged into `main`; the exception ends then |
| CEXC-02 | CS-TST-04 | `frontend/src/main.tsx`, left out of the frontend coverage | It has no logic: it creates the query client with its settings and mounts the app. A unit test would only repeat it, and every end-to-end test loads it. | Owner, 2026-12-15 (the practice 3 prompt names it) | When `main.tsx` gains logic |
| CEXC-03 | MS-03 | Two commits on the throwaway branch `make-it-fail` (`9737ad4`, `5c7e239`) | Practice 5 had to skip the hook with `--no-verify` to prove that CI catches what a skipped hook lets through. | Owner, 2026-12-15 | Ended 2026-12-16: the branch is deleted and was never merged |

## 7. Validation log

| Date | Change (branch) | Catalog version | What changed | By |
|---|---|---|---|---|
| 2026-12-15 | `harness` | 1.0.0 | First version | Drafted by the coding agent, for the owner's review |
| 2026-12-16 | `harness` | 1.0.0 | The SAST row in section 2: CodeQL now fails the run on high and critical findings. | The coding agent, for the owner's review |
| 2026-12-16 | `harness` | 1.0.0 | Practice 5, the security test: CEXC-03 added, already ended. The pre-commit formatter no longer overwrites an edit saved while it runs. | The coding agent, for the owner's review |
| 2026-12-15 | `harness` | 1.0.0 | First green run of CI on GitHub (commit `4f5cd4b`): CS-CHK-05 Met, CGAP-02 closed. | The coding agent, for the owner's review |
| 2026-12-15 | `harness` | 1.0.0 | Security scans added to CI (harness practice 4c): the SAST row, and the dependency scan in CI, in section 2; pip-audit locked as a dev dependency. | The coding agent, for the owner's review |
| 2026-12-15 | `harness` | 1.0.0 | CI added (harness practice 4b): the CI row and notes in section 2; locked installs in CI; CS-CHK-05 and CGAP-02 wait only for the first green run. | The coding agent, for the owner's review |
| 2026-12-15 | `harness` | 1.0.0 | The hooks added (harness practice 4a): the pre-commit and end-of-turn hooks in section 2; CS-CHK-05 narrowed to CI; CGAP-02 narrowed. | The coding agent, for the owner's review |
| 2026-12-15 | `harness` | 1.0.0 | The checks added (harness practice 3): the tools in section 2; CS-GEN-02, CS-GEN-03, CS-TST-04, CS-CHK-01, CS-CHK-02, CS-TS-01, CS-TS-02, CS-UI-01, CS-UI-03, CS-PY-01 and CS-PY-02 now Met, with their first findings fixed; CS-GEN-05 narrowed to commented-out code; CGAP-01 closed; CEXC-02 added for `main.tsx`. | The coding agent, for the owner's review |
