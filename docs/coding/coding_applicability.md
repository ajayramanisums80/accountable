# Coding applicability: Accountable

Which rules in `docs/standards/coding_standards.md` apply to Accountable, which tools meet them, and Accountable's own rules. The layout follows Appendix A of the catalog.

| | |
|---|---|
| Catalog version checked against | 1.0.0 |
| Last validated | 2026-12-15, on branch `harness` |
| Validated by | [Owner] (drafted by the coding agent, for the owner's review) |
| Next validation | When the checks are added (harness practice 3), then at the Design stage of each change |

## 1. Project profile

| Item | Accountable |
|---|---|
| Languages and frameworks | TypeScript with React 19 and Vite (frontend); Python 3.12 with FastAPI, SQLAlchemy Core and Pydantic (backend); Node scripts (`scripts/`) |
| Package managers | npm, with `package-lock.json`; uv, with `uv.lock` |
| Check command, quick check, format command | Today `npm test` (five suites). Coming in practice 3: `npm run check`, `npm run check:quick`, `npm run format`. |
| Code structure defined in | `docs/spec.md` 2.4, "Code structure" |
| Complexity limit, file size limit, coverage target | 15 per function; about 400 lines per file; coverage floors that only rise, with 80% as the goal: backend 95%, frontend set when first measured (`docs/STANDARDS.md` section 4, decision 1) |

## 2. Tools for each check

The tools in the owner's draft of the checks. None of them except tsc and the test runners exist yet. They're added in practice 3's "add the checks" step.

| Check | Frontend (TypeScript, React) | Backend (Python) | Exists today |
|---|---|---|---|
| Format | Prettier | ruff format | No |
| Lint | ESLint with the recommended TypeScript, React Hooks and `jsx-a11y` rules | ruff check | No |
| Complexity 15 | ESLint `complexity` | ruff `C901` | No |
| Types | tsc (`npm run test:types`) | ty | tsc only |
| Tests | Vitest; Playwright for end to end | pytest | Yes |
| Coverage | Vitest coverage | pytest-cov | No |
| Secret scan | gitleaks across the repo | (same) | Installed, not in the checks |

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
| CS-GEN-02 | Gap | Functions are mostly short. There's no complexity check yet to prove it. | | CGAP-01 |
| CS-GEN-03 | Gap | No complexity check yet | | CGAP-01 |
| CS-GEN-04 | To check | | | CGAP-04 |
| CS-GEN-05 | Gap | No linter to find unused code. Commented-out code not yet searched for. | | CGAP-01, CGAP-04 |
| CS-GEN-06 | Met | Spec 2.4: no extra layers, no service or repository classes, no base classes, no generic create, edit and delete helpers | `docs/spec.md` 2.4 | |
| CS-GEN-07 | To check | | | CGAP-04 |
| CS-GEN-08 | Met | Settings are read in one place, `backend/config.py`, and checked at start | `backend/config.py`; `backend/tests/test_app.py` settings tests | |
| CS-GEN-09 | Met | Unexpected errors reach one handler, which logs them and answers in the error format | `backend/tests/test_app.py`: `test_an_unexpected_error_answers_in_the_error_format` | |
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
| CS-TST-04 | Gap | Backend 97% when measured on 2026-12-15 with a temporary pytest-cov, so the floor is 95%. Frontend not measured yet. The floors aren't enforced yet. | | CGAP-01 |
| CS-TST-05 | Met | End-to-end tests use ports 8100 and 5180 with their own database. Time is fixed through the clock. The sample data uses a fixed random seed. | `playwright.config.ts`; `docs/spec.md` 1.6 and 2.7 | |
| CS-TST-06 | Met | Frontend tests sit next to their files. Backend tests are in `backend/tests/`, one file per feature. End-to-end tests are in `e2e/`. | | |
| CS-TST-07 | Met | Playwright tests in Chrome cover each section, and fail on any console error | `e2e/` | |
| CS-TST-08 | Met | Test names say what they prove | for example `test_changes_from_another_website_are_refused` | |

### 3.4 Checks

| Rule | Status | How it's met in Accountable | Evidence | Trigger or gap |
|---|---|---|---|---|
| CS-CHK-01 | Gap | `npm test` runs every suite even when one fails, and prints a summary. Format, lint, complexity, secret scan and coverage aren't in it yet. | `scripts/test-all.mjs` | CGAP-01 |
| CS-CHK-02 | Gap | No quick check or format command yet | | CGAP-01 |
| CS-CHK-03 | Met | `AGENTS.md` says to fix failures at their cause, never loosening a test. Section 6 of this file records exceptions. | `AGENTS.md` Testing | |
| CS-CHK-04 | Met | `AGENTS.md`: run `npm test` before calling work finished. This becomes `npm run check`. | `AGENTS.md` Testing | |
| CS-CHK-05 | Gap | No hooks or CI yet | | CGAP-02 |

### 3.5 TypeScript, React and Python

| Rule | Status | How it's met in Accountable | Evidence | Trigger or gap |
|---|---|---|---|---|
| CS-TS-01, CS-TS-02 | Gap | No Prettier or ESLint yet | | CGAP-01 |
| CS-TS-03 | Met | `strict` is on in both tsconfig files, and `npm run test:types` checks the frontend and the end-to-end tests | `tsconfig.json`, `frontend/tsconfig.json` | |
| CS-TS-04 | Met | No `any` in `frontend/src/` or `e2e/`. ESLint will enforce it once added. | Search on 2026-12-15 | |
| CS-TS-05 | Met | `lib/` formats dates and money with `Intl` set to `en-US`, and money always shows `$` | `frontend/src/lib/format.test.ts`, `money.test.ts` | |
| CS-UI-01 | Gap | No ESLint yet | | CGAP-01 |
| CS-UI-02 | Gap | Six files outside the tokens still have hex colours: `Badge.tsx`, `stages.ts`, `global.css`, `WonLostChart.tsx`, `Funnel.tsx` and `HeroPanel.tsx` | `frontend/src/styles/tokens.css` | CGAP-03 |
| CS-UI-03 | Gap | Focus rings, labels and keyboard moves on the board are in place (spec 2.5, end-to-end tests). There are no `jsx-a11y` rules yet. | `e2e/pipeline.spec.ts` keyboard test | CGAP-01 |
| CS-UI-04 | Met | Components show what the API returns. The board works figures out ahead of the server's answer, then takes the server's answer. | `docs/spec.md` 2.4 | |
| CS-PY-01 | Gap | No ruff yet | | CGAP-01 |
| CS-PY-02 | Gap | Functions have type hints, but no type checker runs | | CGAP-01 |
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
| CGAP-01 | CS-GEN-02, CS-GEN-03, CS-GEN-05, CS-TST-04, CS-CHK-01, CS-CHK-02, CS-TS-01, CS-TS-02, CS-UI-01, CS-UI-03, CS-PY-01, CS-PY-02 | Prettier, ESLint, ruff, the complexity limit, ty, coverage, `npm run check`, `check:quick` and `format` | Harness practice 3, "add the checks" | |
| CGAP-02 | CS-CHK-05 | No hooks or CI | Harness practice 4 | |
| CGAP-03 | CS-UI-02 | Hard-coded colours in six files | With dark mode, which needs every colour in the tokens | |
| CGAP-04 | CS-GEN-01, CS-GEN-04, CS-GEN-05, CS-GEN-07, CS-TST-02 | Not yet checked against the code: names, comments, commented-out code, consistency, brittle tests | One review pass of the code after the checks are in, with findings fixed or listed | |

## 6. Exceptions

Rules in the coding catalog (CS-), Accountable's own rules (PR-CS-) and the working practices in `docs/STANDARDS.md` (MS-) that are deliberately not followed. A **gap** is a rule that should be met and will be. An **exception** is a rule deliberately not followed, with the owner's approval, a reason and a date to review it. An expired exception becomes a gap, or is renewed by the owner.

| Exception | Rule | Where (file or line) | Reason | Approved by | Review by |
|---|---|---|---|---|---|
| CEXC-01 | MS-01 | The `harness` branch | It's a one-off setup of the tooling around the code (docs layout, standards, checks, hooks, CI), done by following `docs/harness_engineering.md` step by step. That document plays the part of its intent and plan, and its security work is recorded in `docs/security/`. So it has no `docs/changes/harness/` folder. | Owner, 2026-12-15 | When `harness` is merged into `main`; the exception ends then |

## 7. Validation log

| Date | Change (branch) | Catalog version | What changed | By |
|---|---|---|---|---|
| 2026-12-15 | `harness` | 1.0.0 | First version | Drafted by the coding agent, for the owner's review |
