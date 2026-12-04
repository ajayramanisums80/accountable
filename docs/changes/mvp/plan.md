# Implementation Plan — Accountable MVP

Based on [intent.md](file:///Users/dda223.lcl/vibeprojects/Antigravity/accountable/docs/intent.md), [spec.md](file:///Users/dda223.lcl/vibeprojects/Antigravity/accountable/docs/spec.md), [TECH_STACK.md](file:///Users/dda223.lcl/vibeprojects/Antigravity/accountable/docs/TECH_STACK.md), and the approved [Mockup 4](file:///Users/dda223.lcl/vibeprojects/Antigravity/accountable/docs/mockups/mockup-4-bento-symmetric.html).

---

## 1. Files that change

### Root & Tooling
- `package.json` *(create)* — Root npm configuration with `frontend` workspace, `@playwright/test` tooling, and required scripts (`dev`, `seed`, `test`).
- `package-lock.json` *(create)* — Locked Node dependency tree for reproducible installs.
- `pyproject.toml` *(create)* — Python `3.12` project manifest pinning/defining backend dependencies (`fastapi`, `uvicorn`, `sqlalchemy`, `pydantic`, `email-validator`, `pytest`, `httpx`).
- `uv.lock` *(create)* — Locked Python dependency tree managed by `uv`.
- `scripts/run-dev.mjs` *(create)* — Cross-platform Node orchestrator starting the FastAPI backend (`uv run uvicorn ...`) and Vite frontend dev server concurrently with clean shutdown on `SIGINT`/`SIGTERM`.
- `.gitignore` *(modify)* — Add `data/` alongside existing `*.db*` ignores so generated local SQLite directory artifacts never enter git.
- `docs/STATUS.md` *(modify)* — Update progress at the end of each phase (`README.md` remains untouched per `docs/TECH_STACK.md`).

### Backend (`backend/`)
- `backend/__init__.py` & `backend/app/__init__.py` *(create)* — Python package markers.
- `backend/app/config.py` *(create)* — Configuration loader resolving `ACCOUNTABLE_DB_PATH` (default `data/accountable.db`), CORS origins, and server defaults.
- `backend/app/db/__init__.py` *(create)* — Package marker.
- `backend/app/db/engine.py` *(create)* — SQLAlchemy Core `Engine` factory with SQLite `PRAGMA foreign_keys=ON` and busy timeout configuration.
- `backend/app/db/tables.py` *(create)* — SQLAlchemy Core `MetaData` and `Table` definitions (`organizations`, `contacts`, `deals`, `activities`), case-insensitive unique functional indexes (`ix_organizations_name_ci`, `ix_contacts_email_ci`), and relational/ordering indexes.
- `backend/app/db/seed.py` *(create)* — Generic B2B sample data generator (8–10 Organizations, 16–20 Contacts across statuses, 20–24 Deals spanning trailing 12 months + active pipeline + overdue deals + manual-probability deal, 30+ Activities including overdue/today/upcoming/completed follow-ups and historical `stage_change` entries) supporting auto-seed-if-empty and `--reset`.
- `backend/app/schemas.py` *(create)* — Consolidated Pydantic v2 request/response models and field validation.
- `backend/app/routers/` *(create)* — Domain route modules (`dashboard.py`, `organizations.py`, `contacts.py`, `deals.py`, `activities.py`) containing SQLAlchemy Core queries and domain rules directly (stage defaults, `Won`/`Lost` auto `close_date`, atomic `position` reordering, read-only `stage_change` generation, Organization delete-unlink, Contact activity cascade + deal unlink, and Organization timeline deduplication) without a pass-through `services/` layer.
- `backend/app/main.py` *(create)* — FastAPI app factory, `GET /api/health`, lifespan startup hook (table creation + automatic seed when empty), CORS middleware, and HTTP exception handling (`400`, `404`, `409`, `422`).
- `backend/tests/` *(create)* — `conftest.py`, `test_organizations.py`, `test_contacts.py`, `test_deals_and_pipeline.py`, `test_activities.py`, `test_dashboard.py`.

### Frontend (`frontend/`)
- `frontend/package.json` *(create)* — Workspace manifest with React 19, TypeScript, Vite, `react-router-dom`, `@tanstack/react-table`, `recharts`, `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`, `lucide-react`, `@fontsource/instrument-sans`, `@fontsource/instrument-serif`, `@fontsource/jetbrains-mono`, Vitest, Testing Library, and `jsdom`.
- `frontend/index.html`, `frontend/tsconfig.json`, `frontend/tsconfig.app.json`, `frontend/vite.config.ts`, `frontend/vitest.config.ts` *(create)* — Vite build/proxy config (`/api` -> FastAPI port via env var or `127.0.0.1:8000`) and Vitest setup.
- `frontend/src/styles/tokens.css` & `frontend/src/styles/global.css` *(create)* — Self-hosted `@fontsource` imports, brand palette variables (`#F0F4F5` surface, `#FFFFFF` cards, `#073B4C` ink, `#06D6A0`/`#047857`, `#FFC145`/`#926000`, `#F78C6B`, `#118AB2`, `#EF476F`), rounded borderless card geometry, and custom thin scrollbars for the Dashboard scrollable panels.
- `frontend/src/types.ts` *(create)* — Shared TypeScript interfaces matching API contracts.
- `frontend/src/api.ts` *(create)* — Single typed `fetch` wrapper and endpoint helpers for `/api/*`.
- `frontend/src/utils.ts` *(create)* — Whole-dollar currency formatter (`$12,500`), local `YYYY-MM-DD` / `< today` overdue helpers, and ordered stage defaults/colors.
- `frontend/src/components/` *(create)* — `Layout.tsx` (top nav + page shell), `ui.tsx` (badges, `EmptyState`, modal shell, `ConfirmDeleteModal`), `DataTable.tsx`, `ActivityTimeline.tsx`, `FormModals.tsx` (Organization, Contact, Deal, and Activity forms; split only if Deal modal grows large).
- `frontend/src/pages/` *(create)* — `DashboardPage.tsx`, `OrganizationsPage.tsx`, `OrganizationDetailPage.tsx`, `ContactsPage.tsx`, `ContactDetailPage.tsx`, `DealsPage.tsx`, `DealDetailPage.tsx`, `PipelinePage.tsx`.
- `frontend/src/App.tsx` & `frontend/src/main.tsx` *(create)* — Browser router (`/` Dashboard, `/organizations`, `/organizations/:id`, `/contacts`, `/contacts/:id`, `/deals`, `/deals/:id`, `/pipeline`) and font/CSS entry point.
- `frontend/src/test/` *(create)* — `setup.ts`, `utils.test.ts`, `DataTable.test.tsx`, `FormModals.test.tsx`, `ActivityTimeline.test.tsx`, `DashboardPage.test.tsx`.

### End-to-End Tests (`e2e/`)
- `e2e/playwright.config.ts` *(create)* — Launches isolated backend (`ACCOUNTABLE_DB_PATH` pointing to a fresh temp SQLite file on a dedicated E2E port) + Vite frontend in Google Chrome.
- `e2e/tests/` *(create)* — `offline-and-layout.spec.ts`, `organizations.spec.ts`, `contacts.spec.ts`, `deals-and-pipeline.spec.ts`, `activities-and-dashboard.spec.ts`, `startup-and-restart.spec.ts`.

---

## 2. Order of work

Work proceeds in 6 sequential phases; each phase explicitly declares which sections of [spec.md](file:///Users/dda223.lcl/vibeprojects/Antigravity/accountable/docs/spec.md) (`Spec §...`) and Success Criteria of [intent.md](file:///Users/dda223.lcl/vibeprojects/Antigravity/accountable/docs/intent.md) (`SC-1`–`SC-8`) it delivers, and ends with a hard verification gate before moving on.

### Phase 1 — Workspace Scaffolding & Dev Orchestration
*Delivers: `Spec §3.1, §3.4–3.5`, `TECH_STACK.md`, `SC-1` (prerequisites & one-command startup foundation)*
1. Initialize `pyproject.toml` for Python 3.12 and generate `uv.lock` via `uv lock` / `uv sync`.
2. Initialize root `package.json`, `.gitignore` (`data/`), and the `frontend/` Vite + React + TypeScript workspace with all runtime and test dependencies installed cleanly into `package-lock.json`.
3. Create `scripts/run-dev.mjs` to start FastAPI and Vite together, forward termination signals cleanly, and wire root scripts `dev`, `seed`, and `test` (propagating non-zero exit codes).
4. **Gate**: Verify `uv run python --version` (`3.12`), `npm --workspace=frontend run build` (TypeScript + Vite compilation), and a clean start/stop cycle of `run-dev.mjs`.

### Phase 2 — Database Schema, Pydantic Models & Sample Seeder
*Delivers: `Spec §1.2, §3.2, §4`, `SC-2` (uniqueness, delete/unlink rules, seed reset)*
1. Implement `backend/app/config.py`, `db/engine.py`, and `db/tables.py` using SQLAlchemy Core exclusively (`MetaData`, `Table`, `sa.Index` functional CI indexes, nullable foreign keys supporting unlinking on Organization/Contact delete).
2. Implement `backend/app/schemas.py` enforcing trimmed non-empty strings, valid email/URL normalization, integer `value >= 0`, `probability` in `0..100`, valid stage/status/kind enums, and `YYYY-MM-DD` date syntax.
3. Implement `backend/app/db/seed.py` (`--reset` CLI + startup auto-seed when tables are empty).
4. **Gate**: Run `npm run seed` against `data/accountable.db` and inspect table row counts and sample values.

### Phase 3 — FastAPI Domain Routers & Backend Test Suite
*Delivers: `Spec §3.3, §5.1`, `SC-2`–`SC-6` (API contracts, SQLAlchemy Core queries & server-side rule enforcement)*
1. Implement `backend/app/routers/` (`organizations.py`, `contacts.py`, `deals.py`, `activities.py`, `dashboard.py`) with cohesive helper functions directly in each domain module enforcing:
   - Organization CRUD, case-insensitive duplicate handling (`409`), detail counts, and unlink-on-delete transaction.
   - Contact CRUD, status filter + search, required `organization_id` check on create/edit, and delete transaction (delete linked activities + set `main_contact_id = NULL` on deals).
   - Deal CRUD, required `organization_id` + matching-org `main_contact_id` validation, default stage probability (`10/25/50/75/100/0`), manual probability preservation when stage is unchanged, auto `close_date = local today` when moving to `Won`/`Lost` (preserving existing `close_date` when reopening), top-of-column `position = 0` insert, atomic `move` across/within columns with contiguous reindexing, and automatic `stage_change` (`is_system = true`) activity logging.
   - Activity CRUD blocking edits/deletes on `is_system = true` (`400`), follow-up completion toggles, and deduplicated Organization roll-up timeline query (`occurred_at DESC, id DESC`).
   - Dashboard aggregations using local system date (`today`) for overdue open deals/follow-ups, expected revenue (`round(value * probability / 100)`), stage funnel totals including `Won` (`New`, `Qualified`, `Proposal`, `Negotiation`, `Won`), and trailing 12 calendar months won deals/revenue.
2. Wire `backend/app/main.py` (`GET /api/health`, lifespan DB init/auto-seed, local CORS).
3. Write `pytest` suites under `backend/tests/` using isolated temporary `ACCOUNTABLE_DB_PATH` databases per test module/function.
4. **Gate**: `uv run pytest` passes 100% with zero skipped tests.

### Phase 4 — Frontend Design System, API Client & Shared Components
*Delivers: `Spec §1.1, §1.2, §2, §3.4`, `brand` skill, `SC-1` (offline fonts), `SC-2` (search/sort tables & delete impact warnings), `SC-5` (timeline & read-only system entries), `SC-7` (brand compliance & empty states)*
1. Configure local `@fontsource/instrument-sans`, `@fontsource/instrument-serif`, and `@fontsource/jetbrains-mono` in `frontend/src/main.tsx` and tokens/surfaces in `tokens.css` & `global.css` strictly adhering to `.agents/skills/brand/SKILL.md` (light mode `#F0F4F5` / `#FFFFFF`, `#073B4C` ink, WCAG-safe darkened `#047857` / `#926000` text accents, no outline borders, no single-edge borders, no gradients).
2. Build `src/types.ts`, `src/api.ts`, and `src/utils.ts` (`formatCurrency`, `isOverdue`, `todayLocalISO`, `STAGES`).
3. Build shared UI primitives: `Layout.tsx` (56px top nav + 5 sections), `ui.tsx` (badges, `EmptyState` with direct CTA/filter-clear button, modal shell, `ConfirmDeleteModal` with exact unlink/cascade counts), `DataTable.tsx` (`@tanstack/react-table` with sorting + search + filter slot), `ActivityTimeline.tsx` (handling manual edit/delete, follow-up checkbox, read-only `stage_change` styling, and Organization roll-up source chips), and `FormModals.tsx` (Organization, Contact, Deal with Organization->Contact cascading dropdown + stage->probability sync, and Activity forms).
4. **Gate**: Type-check (`tsc -b`) and build pass with zero warnings/errors.

### Phase 5 — Frontend Pages, Visual Parity & Frontend Unit Tests
*Delivers: `Spec §1.3 Sections 1–5, §2, §5.2`, Mockup 4 parity, `SC-2`–`SC-7`*
1. Build `OrganizationsPage` + `OrganizationDetailPage` (including normalized clickable website link, quick `"Add contact"` / `"Add deal"` pre-filling the org, plus rolled-up timeline).
2. Build `ContactsPage` (with `All`/`Lead`/`Qualified`/`Customer` filter) + `ContactDetailPage` (organization link, linked deals, activity logging/timeline).
3. Build `DealsPage` + `DealDetailPage` (Overdue highlight in `#EF476F`, timeline with manual + system entries).
4. Build `DashboardPage` matching approved [Mockup 4](file:///Users/dda223.lcl/vibeprojects/Antigravity/accountable/docs/mockups/mockup-4-bento-symmetric.html) and `Spec §1.3`:
   - Top 50/50 Bento row: Open Pipeline hero + stage funnel visual covering `New`, `Qualified`, `Proposal`, `Negotiation`, and `Won` (count + `$value` in brand sequence) on left; 2x2 KPI metrics (`Expected Revenue`, `Won (12 Mo)`, `Active Deals`, `Open Follow-ups` with overdue pill) on right.
   - Full-width combined 12-month Recharts chart pairing **Revenue Won** bars (`#06D6A0`) and **Deals Won** line (`#118AB2`) with custom accessible tooltip.
   - Bottom 50/50 equal-height (`376px` desktop) cards with pinned headers and inner vertical scroll (`overflow-y: auto`) for `Follow-ups` (mark done directly, Overdue first then earliest Upcoming) and `Recent activity`.
   - Clear empty states with direct links/actions for zero won deals, zero follow-ups, and zero activity.
5. Build `PipelinePage`:
   - Board header showing `Open Pipeline Value`, `Expected Revenue`, and `Open Deals Count`.
   - All 6 columns (`New`, `Qualified`, `Proposal`, `Negotiation`, `Won`, `Lost`) rendered side-by-side cleanly at `1280px+`, each showing count, total `$value`, open-stage expected revenue, and compact `+` deal quick-add button.
   - `@dnd-kit` drag-and-drop across any column and within any column with optimistic UI total recalculation + `POST /api/deals/{id}/move` rollback on failure.
6. Write and run Vitest tests (`frontend/src/test/`).
7. **Gate**: `npm --workspace=frontend test` passes 100%.

### Phase 6 — End-to-End Suite, Real-Browser Visual Check & Status Update
*Delivers: `Spec §5.3–5.4`, `SC-1`–`SC-8`*
1. Configure `e2e/playwright.config.ts` with isolated temporary DB + Google Chrome target and implement all 6 E2E specs (including clean-boot `npm run dev` on an empty DB and server-restart persistence).
2. Run full `npm test` (`pytest` -> `vitest` -> Playwright `e2e`), verifying non-zero exit code propagation when a suite fails.
3. Inspect running app screens in Chrome at `1280x800` and `1440x900` against Mockup 4 and `brand` guidelines (typography, contrast, zero outline/single-edge borders, empty states, 6-column alignment, `Won` stage funnel visual, scrollable Dashboard panels).
4. Update `docs/STATUS.md` and run final `npm test` after any final adjustment.

---

## 3. Risks

1. **Offline Font Weight Coverage**
   - *Risk*: Importing incomplete `@fontsource` weights causes silent fallback to system fonts or unintentional network lookups.
   - *Mitigation*: Import exact weights (`400`, `500`, `600`, `700`, plus italic serif if used) in `main.tsx`, avoid external `<link>`/`@import` URLs, and enforce zero external requests in Playwright (`request.url()` assertion).
2. **Drag-and-Drop Reorder & Position Drift**
   - *Risk*: `@dnd-kit` cross-column drops, drops into empty columns, or upward/downward moves inside the same column can miscompute target `position` indices or fail to match DB state on reload.
   - *Mitigation*: Normalize `position` contiguously (`0..N-1`) inside a single backend transaction on every `create` and `move`, test edge indices in `pytest`, and verify exact persisted card order across `page.reload()` in Playwright.
3. **Local Timezone Date Boundary Errors (`YYYY-MM-DD`)**
   - *Risk*: Parsing `YYYY-MM-DD` with `new Date("2026-12-03")` in JS evaluates as UTC midnight, shifting dates backward in negative UTC offsets and misclassifying `Due today` vs `Overdue` or 12-month chart buckets.
   - *Mitigation*: Keep `close_date` and `follow_up_date` as plain `YYYY-MM-DD` strings everywhere; build local calendar date helpers (`new Date(y, m - 1, d)` on client, `datetime.date.today()` on server) and cover boundary dates in unit tests.
4. **Stage Probability vs. Close Date State Machine Edge Cases**
   - *Risk*: Re-saving a Deal modal could accidentally overwrite a custom probability when the stage didn't change, or wipe a historical `close_date` when reopening a `Won`/`Lost` deal.
   - *Mitigation*: Compare incoming `stage` vs persisted `stage` inside the service transaction; reset `probability` to stage default only when `stage` changed without explicit probability override, set `close_date = today` only on entry into `Won`/`Lost` (when unchanged in payload), and leave `close_date` untouched when leaving `Won`/`Lost`.
5. **1280px Viewport Density & Horizontal Overflow**
   - *Risk*: Six side-by-side Pipeline columns or wide data tables can trigger horizontal page scrolling at `1280x800`.
   - *Mitigation*: Use `minmax(0, 1fr)` 6-column layout matching Mockup 4 geometry, compact card density, `tabular-nums` alignment, and automated Playwright assertions checking `document.documentElement.scrollWidth <= window.innerWidth` at `1280x800` and `1440x900` on every route.
6. **Organization->Contact Integrity Across Edits & Deletes**
   - *Risk*: Editing a Deal's Organization while retaining an outdated `main_contact_id` from the prior Organization, or leaving dangling FK constraints when deleting an Organization/Contact.
   - *Mitigation*: Reset and require valid Contact selection in the Deal form inside `FormModals.tsx` whenever Organization changes, reject mismatched Organization/Contact pairs on the backend (`422`), and execute explicit SQLAlchemy Core unlinking/activity cleanup inside delete transactions.
7. **Concurrent Dev Process Cleanup & SQLite Locking**
   - *Risk*: `npm run dev` or `e2e` runs leaving orphaned `uvicorn` processes on port 8000 or hitting transient SQLite write locks.
   - *Mitigation*: Propagate `SIGINT`/`SIGTERM` cleanly to child process groups in `scripts/run-dev.mjs`, configure SQLite busy timeout on engine connect, and run Playwright against a fresh `ACCOUNTABLE_DB_PATH` on dedicated test ports.

---

## 4. Proof

### Requirement Traceability Matrix (`Spec` & `Intent` -> `Phase` -> `Proof`)

| Spec / Success Criterion | Delivered In | Automated & Manual Proof |
|---|---|---|
| `SC-1`, `Spec §1.1, §3.1, §3.5, §4` (One-command local boot, auto-seed, offline fonts, Chrome/desktop target) | Phases 1, 2, 4, 6 | `startup-and-restart.spec.ts` (clean-boot `npm run dev` on empty temp DB), `offline-and-layout.spec.ts` (zero external network requests), Chrome manual check |
| `SC-2`, `Spec §1.2, §1.3 §2–§4, §3.2–3.3` (CRUD, search/sort, CI duplicates `409`, delete unlink/cascade confirmations, `npm run seed`, restart persistence) | Phases 2, 3, 4, 5, 6 | `test_organizations.py`, `test_contacts.py`, `test_deals_and_pipeline.py`, `test_dashboard.py`, `DataTable.test.tsx`, `organizations.spec.ts`, `contacts.spec.ts`, `startup-and-restart.spec.ts` |
| `SC-3`, `Spec §1.3 §2–§3` (Status filter, clickable website URL, detail linked records, Org rolled-up timeline) | Phases 2, 3, 4, 5, 6 | `test_contacts.py`, `test_activities.py`, `ActivityTimeline.test.tsx`, `organizations.spec.ts`, `contacts.spec.ts` |
| `SC-4`, `Spec §1.2–1.3 §5` (6 columns at `1280px+`, stage probabilities, Won/Lost auto `close_date`, top-of-col insert, column `+` add, overdue pills, live totals, card order) | Phases 2, 3, 4, 5, 6 | `test_deals_and_pipeline.py`, `FormModals.test.tsx`, `deals-and-pipeline.spec.ts`, `offline-and-layout.spec.ts` (`1280x800` no horizontal scroll) |
| `SC-5`, `Spec §1.2–1.3 §1/§3/§4` (Log `note`/`call`/`email`, edit/delete manual, read-only `stage_change`, overdue/upcoming follow-ups, mark done anywhere) | Phases 2, 3, 4, 5, 6 | `test_activities.py`, `utils.test.ts`, `ActivityTimeline.test.tsx`, `activities-and-dashboard.spec.ts` |
| `SC-6`, `Spec §1.3 §1` (Dashboard `$12,500` metrics, Expected Revenue, 12-mo won bar+line chart, `New`–`Won` stage funnel, live updates) | Phases 2, 3, 5, 6 | `test_dashboard.py`, `utils.test.ts`, `DashboardPage.test.tsx`, `activities-and-dashboard.spec.ts`, `deals-and-pipeline.spec.ts` |
| `SC-7`, `Spec §2, §1.3` (`brand` palette/typography/borderless surfaces, `Won` funnel visual, symmetric scrollable Dashboard panels, clear empty states w/ CTAs) | Phases 4, 5, 6 | `DataTable.test.tsx`, `DashboardPage.test.tsx`, `offline-and-layout.spec.ts`, `activities-and-dashboard.spec.ts`, Chrome visual audit |
| `SC-8`, `Spec §5.4` (Full real-browser salesperson walkthrough, zero console/page errors, visual sign-off) | Phase 6 | `offline-and-layout.spec.ts` (`console.error` / `pageerror` = 0) + manual Chrome walkthrough across every route |

### Unit & Integration Tests (`pytest` + `vitest`)

#### Backend (`uv run pytest` in `backend/tests/`)
- **Organizations (`test_organizations.py`)**:
  - Create/read/update/list/search organizations across `name`, `industry`, `website`, `notes`.
  - Reject blank names and case-insensitive/whitespace-trimmed duplicate names with `409`.
  - Delete returns exact impacted counts (`contacts`, `deals`), deletes the organization, and unlinks linked Contacts and Deals (`organization_id = NULL`) without deleting them.
- **Contacts (`test_contacts.py`)**:
  - Create/read/update/list with `status` filter (`lead`, `qualified`, `customer`) and text search.
  - Reject missing/invalid `organization_id` on create and edit (`422`), invalid email format (`422`), and case-insensitive duplicate emails (`409`).
  - Delete deletes all linked Activities (`contact_id = id`) and sets `main_contact_id = NULL` on linked Deals while keeping those Deals intact.
- **Deals & Pipeline (`test_deals_and_pipeline.py`)**:
  - Reject missing `organization_id`, missing `main_contact_id`, `main_contact_id` belonging to a different Organization, negative `value`, out-of-range `probability`, or missing `close_date`.
  - Default `probability` applied on create for all 6 stages (`10/25/50/75/100/0`), custom `probability` preserved on non-stage edits, probability reset to new stage default on stage change unless explicitly overridden.
  - Auto-set `close_date = today` on move into `Won`/`Lost`; keep `close_date` unchanged when moving out of `Won`/`Lost` to an open stage.
  - New Deal defaults to `position = 0` (top of stage column) and shifts existing cards cleanly.
  - `POST /api/deals/{id}/move` persists same-column reordering (`top`, `middle`, `bottom`) and cross-column transfers with contiguous `0..N-1` positions and creates a read-only `stage_change` (`is_system = true`) activity `"Moved from X to Y"` only when stage changed.
  - Delete permanently removes the Deal and its linked Activities (`deal_id = id`).
- **Activities & Roll-up (`test_activities.py`)**:
  - Create `note`/`call`/`email` on Contact or Deal with required `description` and `occurred_at`; reject orphaned activities (neither `contact_id` nor `deal_id`).
  - Edit manual activity fields and toggle `follow_up_done`; delete manual activity.
  - Reject `PATCH` and `DELETE` on `is_system = true` (`stage_change`) entries with `400`.
  - Organization detail timeline aggregates Contact activities + Deal activities newest-first (`occurred_at DESC, id DESC`) and deduplicates entries linked to both a Contact and a Deal of the same Organization.
- **Dashboard & Seeder (`test_dashboard.py`)**:
  - Exact KPI sums (`open_pipeline_value`, `open_deals_count`, `expected_revenue` using `round(value * probability / 100)`, `won_last_12_months` value & count, `open_follow_ups_count`, `overdue_follow_ups_count`).
  - Stage funnel aggregates all funnel stages including `Won` (`New`, `Qualified`, `Proposal`, `Negotiation`, `Won`) with exact counts and dollar totals.
  - Trailing 12-month series excludes deals older than 12 months and `Lost`/open deals, and correctly handles local date overdue predicates (`< today` overdue vs `== today` upcoming).
  - Open follow-ups sorted overdue first, then ascending `follow_up_date`.
  - `seed.py` idempotency (auto-seeds empty DB once, `--reset` cleanly restores sample dataset).

#### Frontend (`npm --workspace=frontend test` via `vitest`)
- `utils.test.ts` — `$12,500` whole-dollar currency formatting (`$0`, `$500`, `$12,500`, `$1,250,000`), percentage formatting, `expectedRevenue` calculation, and local calendar `YYYY-MM-DD` comparison ensuring `< today` is overdue, `== today` is due today / not overdue, and `> today` is upcoming regardless of local timezone offset.
- `DataTable.test.tsx` — Search filtering, column sorting, and `"No results"` empty-state rendering with `"Clear search"` / `"Clear filters"` action.
- `FormModals.test.tsx` — Selecting Organization filters Main Contact dropdown and resets mismatched Contact in Deal modal; changing Stage pre-fills default probability while respecting manual override; inline validation messages for required fields.
- `ActivityTimeline.test.tsx` — Manual entries render Edit/Delete/Follow-up-done controls; `stage_change` entries render without Edit/Delete controls; Organization roll-up renders Contact/Deal source chips.
- `DashboardPage.test.tsx` — Renders symmetric Bento layout, `New`–`Won` stage funnel visual, combined Recharts bar+line monthly chart, empty states with direct links/actions when zero follow-ups/won deals exist, overdue badge highlight, and follow-up done toggle callback.

### End-to-End Tests (`@playwright/test` in Google Chrome against isolated temp DB)
1. **`offline-and-layout.spec.ts`**:
   - Navigates through `/`, `/organizations`, `/contacts`, `/deals`, `/pipeline`, and detail pages at `1280x800` and `1440x900`.
   - Asserts zero external network requests (all fonts/assets served locally), zero `console.error` / `pageerror`, zero failed `5xx` responses, and `scrollWidth <= innerWidth` across every screen.
   - Verifies Dashboard bottom `Follow-ups` and `Recent activity` cards match in height and scroll vertically when overflowing, and confirms the Dashboard stage funnel visual includes `Won`.
2. **`organizations.spec.ts`**:
   - Create an Organization (including normalized clickable `website` URL), search for it, attempt duplicate case-insensitive name (verifies error message), edit details, open detail page, verify website link, rolled-up timeline & linked lists, test delete confirmation count text, and verify deleting unlinks linked Contact/Deal (`"Unassigned"`) rather than deleting them.
3. **`contacts.spec.ts`**:
   - Create Contact linked to an Organization, filter by status (`Lead` -> `Qualified` -> `Customer`), search by name/email, enforce duplicate email rejection, edit Contact, test delete confirmation warning (`N activities`, `M deals`), and confirm Contact deletion removes its activities and unlinks its Deals.
4. **`deals-and-pipeline.spec.ts`**:
   - Add Deal from `/deals` table (requiring Organization + matching Main Contact) and confirm it appears at the top of its Pipeline column (`position 0`).
   - Verify Pipeline board metrics (`Open Pipeline`, `Expected Revenue`, `Open Deals`) and per-column totals/expected revenue update on stage move.
   - Drag Deal across columns (`New` -> `Proposal` -> `Won`), verify probability updates (`50%` -> `100%`), `close_date` auto-sets to today on `Won`, totals update immediately, and order persists after full page reload.
   - Reorder Deal vertically inside a column, add a Deal directly via a column `+` button, and confirm `"Moved from ... to ..."` read-only activity appears on Deal detail without Edit/Delete buttons.
5. **`activities-and-dashboard.spec.ts`**:
   - Log a `call`/`note` with an overdue `follow_up_date` and an upcoming `follow_up_date` on a Deal and Contact.
   - Return to Dashboard `/`, verify Overdue indicator appears and follow-up count updates, mark the overdue follow-up **Done** directly from the Dashboard, reload, and verify both Dashboard KPI count and the Deal/Contact timeline reflect completion.
   - Verify empty-state UI with direct action buttons when filtering searches with zero matches.
6. **`startup-and-restart.spec.ts`**:
   - Spawns `scripts/run-dev.mjs` (`npm run dev` orchestrator) on isolated ephemeral ports pointing at an absent temporary SQLite file (`ACCOUNTABLE_DB_PATH`).
   - Verifies clean boot reaches `/` populated with sample data, creates/updates a record in Chrome, stops `run-dev.mjs` cleanly (no orphaned backend/frontend process), restarts `run-dev.mjs` against the **same** temp SQLite file, and verifies the user change is still present.
   - Runs `backend.app.db.seed --reset` against the temp DB and confirms sample data is cleanly restored; verifies `npm test` runner script propagates non-zero exit status on failure.

### Manual Confirmation Checklist (`SC-1`, `SC-7`, `SC-8`)
Run manually after automated `npm test` passes to cover what browser automation cannot judge on its own:
1. **Visual & Brand Sign-Off**: Open every screen (`/`, `/organizations`, `/organizations/:id`, `/contacts`, `/contacts/:id`, `/deals`, `/deals/:id`, `/pipeline`) in Google Chrome at `1280px+` and inspect by eye against [Mockup 4](file:///Users/dda223.lcl/vibeprojects/Antigravity/accountable/docs/mockups/mockup-4-bento-symmetric.html) and [.agents/skills/brand/SKILL.md](file:///Users/dda223.lcl/vibeprojects/Antigravity/accountable/.agents/skills/brand/SKILL.md) (fonts, contrast, `$12,500` formatting, no outline/single-edge borders or gradients, symmetric Bento cards, chart tooltip legibility, empty states, and 6-column Pipeline spacing).
2. **Mouse / Trackpad Ergonomics**: Physically drag deals with a pointer across columns (including `Won` and `Lost`) and reorder cards inside a column; scroll inside the Dashboard `Follow-ups` and `Recent activity` lists to confirm natural pointer and scroll feel.
3. **Non-Chrome Browser Spot-Check**: Open the running app in **Safari** (and **Microsoft Edge** if installed) to verify fonts, layouts, scrollbars, drag-and-drop, and date pickers render cleanly outside Chrome.
4. **Interactive Operator Flow**: Run `npm run dev` in a clean terminal, click through everyday salesperson actions, stop with `Ctrl+C` (confirming clean shutdown), restart `npm run dev` to confirm edits remain, and run `npm run seed` to confirm sample data reset.
5. **True Offline Sanity Check *(optional)***: Temporarily disable network/Wi-Fi, run `npm run dev`, and navigate all routes to confirm everything loads cleanly with zero internet access.
