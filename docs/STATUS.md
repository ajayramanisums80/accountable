# Status

## How to Run
- **Start the app** (FastAPI backend on `127.0.0.1:8000` + Vite frontend on `127.0.0.1:5173`): `npm run dev`
- **Reset database to sample data**: `npm run seed`
- **Run all tests** (backend `pytest`, frontend `vitest`, and Playwright Chrome E2E): `npm test`

## Done
- Moved brand guidelines into the `brand` project skill (`.agents/skills/brand/SKILL.md`), deleted `docs/BRAND.md`, and updated `AGENTS.md`.
- Finalized `docs/intent.md` with clarified MVP scope, stage defaults, deletion/unlink rules, activity roll-ups, read-only stage-change entries, required fields/case-insensitive uniqueness/validation rules, overdue and pipeline layout rules, prerequisites, offline font/currency constraints, and success criteria.
- Wrote `docs/spec.md` covering upfront engineering/design concerns, full MVP requirements, brand-aligned UI design, SQLAlchemy Core schema, FastAPI API endpoints, sample data, and testing/verification plan.
- Created four HTML design mockups of the Dashboard and Pipeline (`docs/mockups/`) with Playwright screenshots at 1280px desktop width; finalized and approved `docs/mockups/mockup-4-bento-symmetric.html` alongside `docs/spec.md`.
- Wrote `docs/plan.md` covering all files, 6 spec-mapped implementation phases, risks, unit/E2E proofs, and manual confirmation checklist.
- **Phase 1 — Workspace Scaffolding & Dev Orchestration**: Configured `pyproject.toml` (Python 3.12 + `uv.lock`), root & `frontend/` npm workspaces (`package.json`, `package-lock.json`), `data/` in `.gitignore`, and `scripts/run-dev.mjs`.
- **Phase 2 — Database Schema, Pydantic Models & Sample Seeder**: Implemented `backend/app/config.py`, `backend/app/db/engine.py`, `backend/app/db/tables.py` (SQLAlchemy Core tables and case-insensitive functional indexes), `backend/app/schemas.py`, and `backend/app/db/seed.py` (auto-seed-if-empty and `--reset`).
- **Phase 3 — FastAPI Domain Routers & Backend Test Suite**: Implemented domain routers (`organizations.py`, `contacts.py`, `deals.py`, `activities.py`, `dashboard.py`) and `backend/app/main.py`, plus `backend/tests/` (`pytest`).
- **Phase 4 — Frontend Design System, API Client & Shared Components**: Configured bundled `@fontsource/*` fonts, `tokens.css`, `global.css`, `types.ts`, `api.ts`, `utils.ts`, `Layout.tsx`, `ui.tsx`, `DataTable.tsx`, `ActivityTimeline.tsx`, and `FormModals.tsx`.
- **Phase 5 — Frontend Pages, Visual Parity & Frontend Unit Tests**: Implemented Dashboard (`DashboardPage.tsx`), Organizations/Contacts/Deals list & detail pages, `@dnd-kit` Pipeline board (`PipelinePage.tsx`), `App.tsx`, and Vitest unit/component tests (`frontend/src/test/`).
- **Phase 6 — End-to-End Suite, Chrome Visual Check & Verification**: Implemented Playwright specs (`e2e/tests/`) running against isolated temporary SQLite databases in Chrome, inspected rendered Dashboard, Pipeline, and Detail pages visually at 1280px, and verified `npm test` (`pytest` + `vitest` + Playwright E2E) passing.
- **Manual Confirmation Checklist**: User completed manual testing and confirmed all checks look good (`c6af0a6`).
- **Test Runner Documentation & Verification**: Documented `npm test` in `AGENTS.md` (`uv run pytest`, `vitest run`, `npx playwright test -c e2e/playwright.config.ts`, failing fast via `&&` on any failure) and verified the full `npm test` suite passes cleanly (9 backend tests, 9 frontend tests, 7 E2E tests).
- **Mockup Parity Audit & Visual Polish**: Compared the running app against `docs/mockups/mockup-4-bento-symmetric.html` / `.png` via Chrome Playwright at 1280px and refined the floating header & white segmented pill nav (`global.css`), linear Won deals chart line without negative-dip overshoot (`DashboardPage.tsx`), clean hairline-divided `Recent activity` feed with `latest` count pill and hover-reveal `Follow-ups` checkboxes (`DashboardPage.tsx`, `global.css`), full-width `PipelineCard` titles with bottom-row `Overdue` pill, green `100%` Won badge, compact `track-sum` header (`PipelinePage.tsx`), and Raspberry `Lost` track accent (`utils.ts`). Re-verified `npm --workspace=frontend run build` and `npm test` (`25 passed`).

- **Review Fixes (`docs/REVIEW.md` vs `main`)**: Recorded and resolved all Important issues and Nits discovered in review:
  - Fixed `pendingExitCode` propagation in `scripts/run-dev.mjs` so child crashes exit non-zero instead of being masked by sibling `SIGTERM` cleanup (keeping default process-group attachment so Playwright `webServer` teardown never hangs).
  - Added SQLite signed 64-bit bounds (`SqliteId`, `PathId`, `NonNegInt`) across `backend/app/schemas.py` and router path parameters so overflow inputs return `422`, plus shared `reject_null_fields` validation so `PATCH` rejects explicit `null` on required scalar fields.
  - Added shared `like_contains` wildcard escaping for `%`/`_`, added `deals_count` (total linked deals) to `OrganizationOut` (`fetch_org_out_map`), added optional `insert_at` on `POST /api/deals`, and reindexed remaining `deals.position` values in `delete_deal`.
  - Fixed `ContactModal` to keep `organization_id: null` empty instead of pre-selecting `organizations[0]`; added `AbortController` cancellation on list searches (`OrganizationsPage`, `ContactsPage`, `DealsPage`) and serialized `PipelinePage.handleDragEnd` moves; added `try/catch`, `deleteError`, and positive-integer route-ID checks across detail pages; prevented `Modal` close while `disableClose` (`busy`/`saving`) is active; matched `docs/spec.md` §1.2 delete wording on `OrganizationsPage`; disabled `PipelinePage` `+` quick-add when Organizations/Contacts are empty; and removed `overflow-x: hidden` from `html, body` so Playwright checks real page width.
  - Added regression tests (`test_organizations.py`, `test_deals_and_pipeline.py`, `FormModals.test.tsx`) and verified `npm --workspace=frontend run build` plus `npm test` (`11` backend tests, `10` frontend Vitest tests across 5 files, and `7` Playwright E2E tests — all passing).

- **Re-Review Fixes (`docs/REVIEW.md` vs `main`)**: Recorded and resolved all Important issues and Nits from the second review pass:
  - Fixed `PipelinePage.tsx` `load(preserveError = false)` and failed-move `catch` rollback so `setError(...)` is preserved and displayed after rollback `load(true)` completes.
  - Added `AbortSignal` support to `api.*.get(id, signal)` and cleared `detail`/`error` while aborting superseded requests across `OrganizationDetailPage.tsx`, `ContactDetailPage.tsx`, and `DealDetailPage.tsx` when navigating directly between IDs.
  - Added a `## How to Run` section (`npm run dev`, `npm run seed`, `npm test`) to `docs/STATUS.md` per `docs/TECH_STACK.md`.
  - Unified `scripts/run-dev.mjs` spawn-error cleanup via `initiateExit(1)` + `_ended` tracking so sibling processes finish `SIGTERM` cleanup before exit.
  - Enforced the 500-character limit after `normalize_website` prepends `https://` in `backend/app/schemas.py`.
  - Broadened `isAbortError` in `frontend/src/utils.ts` to match both `DOMException` and `Error` with `name === "AbortError"`.
  - Replaced fixed reload timing in `e2e/tests/deals-and-pipeline.spec.ts` with awaiting `POST /api/deals/*/move` responses.
  - Added regression tests (`test_organizations.py`, `utils.test.ts`, `DetailAndPipeline.test.tsx`) and verified `npm test` passes (`11` backend tests, `13` frontend Vitest tests across 6 files, `7` Playwright E2E tests).

- **Third Review Fixes (`docs/REVIEW.md` vs `main`)**: Recorded and resolved the remaining Important finding and all 4 Nits:
  - Added `onDragCancel={() => setActiveDealId(null)}` on `<DndContext>` in `PipelinePage.tsx` so cancelled drags dismiss `<DragOverlay>`.
  - Updated `DealUpdate._reject_nulls` in `backend/app/schemas.py` to reject explicit `{"probability": null}` when `stage` is unchanged while preserving reset-to-default when `stage` changes.
  - Added monotonic `loadSeqRef` sequence guards across `DashboardPage.tsx`, list pages (`OrganizationsPage`, `ContactsPage`, `DealsPage`), and detail pages (`OrganizationDetailPage`, `ContactDetailPage`, `DealDetailPage`), incrementing cleanly on navigation/cleanup to ignore stale post-mutation responses.
  - Reset all modal/error/busy flags on `:id` transitions across `OrganizationDetailPage.tsx`, `ContactDetailPage.tsx`, and `DealDetailPage.tsx`.
  - Added regression assertions in `backend/tests/test_deals_and_pipeline.py` and `frontend/src/test/DetailAndPipeline.test.tsx`, and verified `npm --workspace=frontend run build` and `npm test` (`11` backend tests, `13` frontend Vitest tests across 6 files, `7` Playwright E2E tests — all passing).
- **Documentation Reorganization (`main`)**:
  - Moved historical MVP `intent.md` and `plan.md` into `docs/changes/mvp/`.
  - Rewrote `docs/spec.md` as the single authoritative product specification as it stands today (incorporating the problem statement without delegating authority to `intent.md`).
  - Updated `AGENTS.md` to direct reading `docs/spec.md` first and storing per-change `intent.md` / `plan.md` under `docs/changes/<branch name>/` (reading only the current change's folder).
  - Updated `docs/REVIEW.md` to explicitly flag any code or behavior not described in `docs/spec.md`.
- **Coding Standards Wiring (`main`)**:
  - Added `docs/STANDARDS.md` to `AGENTS.md` (`## Where to find things`).
  - Updated `docs/REVIEW.md` (`## Passes`) to check changes against `docs/STANDARDS.md`.
- **Verification Harness & Code Quality Checks (`harness`)**:
  - Added `npm run check`, `npm run check:quick`, and `npm run format` across root `package.json`, `frontend/package.json`, `pyproject.toml`, `frontend/eslint.config.js`, `frontend/vitest.config.ts`, and `.gitleaks.toml`.
  - Enforced Prettier, ESLint (TypeScript, React Hooks, `jsx-a11y`, `complexity <= 15`), `tsc --noEmit`, Ruff (`format --check`, `check`, `C901 <= 15`), `ty check`, `gitleaks --redact` (allowing only `.env`), and `>=80%` coverage gates on both backend and frontend unit tests, followed by Playwright E2E tests.
  - Resolved lint, type, accessibility, and cyclomatic complexity issues across backend and frontend without inline suppressions, added behaviour-focused unit tests bringing frontend coverage to >=80% across all metrics, and documented `npm run check` in `AGENTS.md`.
- **Git & Coding-Agent Hooks (`harness`)**:
  - Added `lefthook` pre-commit hook (`lefthook.yml`, `package.json` `"prepare": "lefthook install"`) that formats staged frontend/backend files with `stage_fixed: true`, then runs ESLint, `tsc --noEmit`, `ruff check`, `ty check`, and `gitleaks git --pre-commit --staged --redact` (skipping unit and E2E tests).
  - Added Antigravity lifecycle hooks in `.agents/hooks.json`:
    - `Stop` (`.agents/hooks/check_quick_on_stop.py`): runs `npm run check:quick` at turn completion, feeds failures back once (`decision: "continue"`), and allows stop on continuation (`continuationActive: true` or `executionNum > 0`).
    - `PreToolUse` (`.agents/hooks/block_env_edit.py`): blocks edits to `.env` across file-editing tools and mutating shell commands.
- **GitHub Actions CI (`harness`)**:
  - Added `.github/workflows/ci.yml` with a `check` job on every branch push (`push.branches: ["**"]`) that installs checksum-verified `gitleaks` (`8.30.1`) and scans the repo first, sets up Node `26` (`actions/setup-node@v7`) and latest `uv` (`astral-sh/setup-uv@v10.4.2`), installs locked dependencies (`npm ci`, `uv sync --locked`), runs `npm run check` using the runner's Google Chrome, and uploads `playwright-report/` and `test-results/` on failure (`e2e/playwright.config.ts` configured with `html` reporter + `open: "never"`).
  - Hardened `e2e/tests/startup-and-restart.spec.ts` for slower 2-core CI runners (`test.slow()`, `30s` readiness polling with drained child logs, distinct port pairs per restart, and `20s` first-render wait).
- **Dark Mode (`dark-mode`)**:
  - Updated `docs/spec.md`, `.agents/skills/brand/SKILL.md`, and completed `docs/changes/dark-mode/{intent,plan}.md` covering tokenized colors, readable Midnight slate dark palette (`#0B252E` canvas, `#11323F` cards/panels, `#173E4E` / `#194454` nested surfaces, `#E3ECEF` ink, calmed `#B9274E` solid danger/alert buttons/pills, balanced status/stage pills, and WCAG AA contrast tokens), header toggle (`"Dark mode"` / `"Light mode"`), and `localStorage` persistence.
  - Replaced remaining hardcoded colors in `frontend/src/styles/global.css`, `frontend/src/utils.ts`, `frontend/src/pages/DashboardPage.tsx`, `frontend/src/pages/DealsPage.tsx`, and `frontend/src/pages/DealDetailPage.tsx` with `:root` + `[data-theme="dark"]` CSS custom properties in `frontend/src/styles/tokens.css`, added `frontend/src/theme.ts` and the pre-paint `<head>` script in `frontend/index.html`, and wired the toggle button into `frontend/src/components/Layout.tsx`.
  - Saved desktop screenshots (`dashboard-light.png`, `dashboard-dark.png`, `pipeline-light.png`, `pipeline-dark.png`) in `docs/changes/dark-mode/`, added unit tests (`frontend/src/test/theme.test.tsx`) and E2E tests (`e2e/tests/dark-mode.spec.ts`), and verified all checks pass.
- **Harness Improvement Process (`dark-mode`)**:
  - Added `docs/IMPROVE.md` and wired it into `AGENTS.md`; ran post-review harness improvements updating `docs/REVIEW.md` (multi-route/state UI and CSS token checks) and removing stale token/gap notes across `docs/spec.md` and `docs/HARNESS_NOTES.md`.

## Next
- Start future changes on feature branches with `docs/changes/<branch name>/intent.md` and `plan.md`, keeping `docs/spec.md` updated as the source of truth.
