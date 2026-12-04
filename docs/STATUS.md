# Status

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

## Next
- Stage and commit updated files when ready.
