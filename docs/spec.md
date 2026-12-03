# Accountable MVP — Specification & Design

## Concerns & Design Mitigations

1. **Six Pipeline columns at 1280px width**: `docs/intent.md` requires all six stages (`New`, `Qualified`, `Proposal`, `Negotiation`, `Won`, `Lost`) side-by-side at 1280px+ with no horizontal board scroll at desktop widths. A traditional left sidebar would leave ~165px per column, causing cramped wrapping.
   - **Mitigation**: Use a compact **top horizontal navigation bar** (`56px` high) instead of a side rail, giving the Pipeline board ~1,232px of usable width at 1280px (~195px per column) with concise card anatomy, single-line truncation with full titles on hover/detail view, and `JetBrains Mono` compact numbers.
2. **Light-mode contrast for Sea Green & Marigold**: Per the `brand` skill, Sea Green (`#06D6A0`) and Marigold (`#FFC145`) are too bright for small text on white or `#F0F4F5` surfaces.
   - **Mitigation**: Use `#06D6A0` and `#FFC145` as fills with Midnight (`#073B4C`) text, or for chart series/accents. For text, badges, and status indicators on light backgrounds, use Midnight (`#073B4C`) or darkened accessible variants (`#047857` for positive/won text, `#926000` for warning/secondary text, `#C24124` for coral accents).
3. **Zero external network requests vs. Google Fonts**: `intent.md` mandates offline operation with zero external network requests, while `brand` specifies Google Fonts (`Instrument Sans`, `Instrument Serif`, `JetBrains Mono`).
   - **Mitigation**: Bundle self-hosted `@fontsource` packages (`@fontsource/instrument-sans`, `@fontsource/instrument-serif`, `@fontsource/jetbrains-mono`) in `frontend/` and verify in Playwright E2E tests that zero external network requests occur.
4. **Case-insensitive uniqueness & nullable links on delete in SQLite (SQLAlchemy Core)**: `intent.md` requires Organization `name` and Contact `email` to be unique case-insensitively after trimming, requires `organization_id` (Contacts/Deals) and `main_contact_id` (Deals) during creation/editing, yet requires deleting an Organization or Contact to **unlink** dependent records rather than delete or block them.
   - **Mitigation**: Keep `organization_id` and `main_contact_id` nullable at the SQLite schema level while enforcing non-null presence in API create/update validation. Enforce case-insensitive trimmed uniqueness via functional unique indexes in SQLAlchemy Core (`sa.Index(..., sa.func.lower(sa.func.trim(col)), unique=True)`) plus clean `409 Conflict` API responses. Execute unlink/delete operations explicitly inside atomic SQLAlchemy Core transactions (`with engine.begin() as conn:`) rather than relying on SQLite cascade pragmas.
5. **Atomic Pipeline moves & custom card ordering**: Dragging a card within or across columns must persist exact order, update stage probability (only when stage changes), auto-set `close_date` on `Won`/`Lost`, and emit a read-only stage-change entry—without race conditions or duplicate entries.
   - **Mitigation**: Maintain an integer `position` per deal within its stage (0-indexed contiguous positions; new deals from the Deals table insert at position `0` and shift existing deals down, or append/insert cleanly in one transaction). Handle all stage/order transitions through a dedicated atomic `POST /api/deals/{id}/move` endpoint.
6. **Local-date consistency for overdue & auto-close-date**: Single-user local apps can suffer off-by-one date bugs if the backend evaluates "today" in UTC while the browser displays local dates.
   - **Mitigation**: Store `close_date` and `follow_up_date` as ISO date strings (`YYYY-MM-DD`) and compute "today" on the backend with `datetime.date.today()` (local system date), matching the user's browser on the same machine.
7. **Cross-platform startup & isolated test DB**: `npm run dev`, `npm run seed`, and `npm test` must behave identically on macOS, Linux, and Windows without leaving orphaned processes or mutating user data during tests.
   - **Mitigation**: Orchestrate root scripts via cross-platform Node scripts in `scripts/` (or `concurrently`), pass `ACCOUNTABLE_DB_PATH` so `pytest` and Playwright run against isolated temporary SQLite databases, and configure Playwright `webServer` to launch the app cleanly per test run.

---

## 1. Product Scope & Functional Requirements

### 1.1 Navigation & Global Shell
- Top navigation bar (`56px` height, white `#FFFFFF` surface, no bottom border—separated from `#F0F4F5` page canvas by surface contrast and subtle spacing):
  - Brand mark + wordmark **Accountable** on the left (`Instrument Sans` semi-bold, Midnight `#073B4C`).
  - Five primary navigation items matching the five sections:
    1. **Dashboard** (`/`) — default landing page
    2. **Organizations** (`/organizations`)
    3. **Contacts** (`/contacts`)
    4. **Deals** (`/deals`)
    5. **Pipeline** (`/pipeline`)
- Desktop-first layout targeting `1280px+` widths cleanly with no unintended horizontal page scroll.
- Light mode only in MVP.

---

### 1.2 Record Schemas & Validation Rules

#### Organization
| Field | Type | Rules |
|---|---|---|
| `id` | Integer PK | Auto-generated |
| `name` | String | **Required**, trimmed, **unique case-insensitively** |
| `website` | String | Optional; if provided, accept valid `http(s)://` URL or domain (normalized cleanly) |
| `industry` | String | Optional |
| `notes` | Text | Optional |
| `created_at` | DateTime | ISO-8601 local timestamp |
| `updated_at` | DateTime | ISO-8601 local timestamp |

- **Delete behavior**: Confirmation dialog shows exact count of linked Contacts and Deals and states: *"Deleting this organization will unlink N contact(s) and M deal(s) (they will remain without an organization)."* Sets `organization_id = NULL` on linked Contacts and Deals.

#### Contact
| Field | Type | Rules |
|---|---|---|
| `id` | Integer PK | Auto-generated |
| `name` | String | **Required**, trimmed |
| `email` | String | **Required**, valid email format, trimmed, **unique case-insensitively** |
| `phone` | String | Optional |
| `job_title` | String | Optional |
| `organization_id` | Integer FK (nullable in DB) | **Required on create and edit** |
| `status` | Enum | **Required**: `lead`, `qualified`, `customer` (default `lead`) |
| `created_at` | DateTime | ISO-8601 local timestamp |
| `updated_at` | DateTime | ISO-8601 local timestamp |

- Note: A lead is simply a Contact with `status = "lead"`; there is no separate Leads entity or route.
- **Delete behavior**: Confirmation dialog shows exact count of linked Activities and Deals and states: *"Deleting this contact will permanently delete N activity/activities and unlink them from M deal(s)."* Deletes all Activities with `contact_id = id`, and sets `main_contact_id = NULL` on linked Deals.

#### Deal
| Field | Type | Rules |
|---|---|---|
| `id` | Integer PK | Auto-generated |
| `name` | String | **Required**, trimmed |
| `organization_id` | Integer FK (nullable in DB) | **Required on create and edit** |
| `main_contact_id` | Integer FK (nullable in DB) | **Required on create and edit**; must belong to the selected `organization_id` |
| `stage` | Enum | **Required**: `New`, `Qualified`, `Proposal`, `Negotiation`, `Won`, `Lost` |
| `value` | Integer | **Required**: whole US dollars `>= 0` (formatted as `$12,500`) |
| `probability` | Integer | `0`–`100` (defaults to stage default on create unless manually edited) |
| `close_date` | Date (`YYYY-MM-DD`) | **Required on create and edit** (expected close date when open; actual close date when Won/Lost) |
| `position` | Integer | Ordering index within the deal's `stage` column (`0` = top) |
| `created_at` | DateTime | ISO-8601 local timestamp |
| `updated_at` | DateTime | ISO-8601 local timestamp |

- **Default Stage Probabilities**:
  - `New`: `10%`
  - `Qualified`: `25%`
  - `Proposal`: `50%`
  - `Negotiation`: `75%`
  - `Won`: `100%`
  - `Lost`: `0%`
- **Stage & Probability Rules**:
  - When creating a deal, selecting a stage pre-fills `probability` with that stage's default; user may override it manually.
  - When editing a deal or moving it on the Pipeline board:
    - If `stage` changes, `probability` automatically resets to the new stage's default (unless explicitly overridden in the same edit form submission).
    - If `stage` does not change, a manually set `probability` is preserved.
  - When a deal moves into `Won` or `Lost` (from another stage), `close_date` automatically sets to **today** (local date, `YYYY-MM-DD`) unless the user explicitly changed `close_date` in the same edit form. Moving a deal out of `Won` or `Lost` back to an open stage keeps its existing `close_date` as-is for the user to adjust.
- **Overdue Rule**: An open deal (`stage` not in `{"Won", "Lost"}`) with `close_date < today` (local date) is marked **Overdue** in the Deals table and on its Pipeline card.
- **Delete behavior**: Confirmation dialog shows exact count of linked Activities and states: *"Deleting this deal will permanently delete N activity/activities."* Deletes all Activities with `deal_id = id`.

#### Activity
| Field | Type | Rules |
|---|---|---|
| `id` | Integer PK | Auto-generated |
| `kind` | Enum | `note`, `call`, `email`, or `stage_change` |
| `contact_id` | Integer FK (nullable) | Linked Contact (for activities logged on a Contact, or optionally linked) |
| `deal_id` | Integer FK (nullable) | Linked Deal (for activities logged on a Deal, or system stage-change entries) |
| `description` | Text | **Required**, trimmed |
| `occurred_at` | DateTime | **Required**, ISO-8601 local timestamp (defaults to current local date/time in UI) |
| `follow_up_date` | Date (`YYYY-MM-DD`) | Optional (`NULL` if no follow-up; always `NULL` for `stage_change`) |
| `follow_up_done` | Boolean | Default `false` (ignored when `follow_up_date` is `NULL`) |
| `is_system` | Boolean | `true` for `stage_change`, `false` for manual `note`/`call`/`email` |
| `created_at` | DateTime | ISO-8601 local timestamp |
| `updated_at` | DateTime | ISO-8601 local timestamp |

- **Business Rules**:
  - Manual activities (`note`, `call`, `email`) are logged directly from a **Contact** or **Deal** page (not directly on an Organization).
  - Every activity must link to at least one of `contact_id` or `deal_id` (for `stage_change`, `deal_id` is set).
  - When a deal changes stage (including to `Won` or `Lost`), the backend automatically inserts a read-only `stage_change` activity (`is_system = true`) with `description = "Moved from {old_stage} to {new_stage}"` and `occurred_at = now`.
  - Manual activities (`is_system = false`) can be edited, deleted (with confirmation), and have their follow-up marked done/undone. System entries (`is_system = true`) cannot be edited or deleted.
  - **Organization Roll-up Timeline**: Opening an Organization displays a combined timeline (newest first by `occurred_at DESC, id DESC`) of all activities belonging to any Contact of that Organization or any Deal of that Organization (deduplicated if linked to both), clearly badging which Contact or Deal each entry belongs to.
  - **Follow-up Classification**: Open follow-ups (`follow_up_date IS NOT NULL AND follow_up_done = false`) are **Overdue** when `follow_up_date < today` (local date) and **Upcoming** when `follow_up_date >= today`.

---

### 1.3 Section Specifications

#### Section 1: Dashboard (`/`)
Landing screen showing the full sales picture at a glance:
1. **Top KPI Summary Row (4 cards)**:
   - **Open Pipeline**: sum of `value` across open deals (`New`, `Qualified`, `Proposal`, `Negotiation`) + open deal count.
   - **Expected Revenue**: sum of `round(value * probability / 100)` across open deals.
   - **Won (Last 12 Months)**: total `value` of `Won` deals with `close_date` in the trailing 12 calendar months + won deal count.
   - **Open Follow-ups**: total open follow-ups count, with overdue count highlighted in Raspberry `#EF476F` if `> 0`.
2. **Charts Row (visually prominent, crisp brand palette)**:
   - **Deals Won & Revenue Won — Last 12 Months**:
     - **Bar Chart**: Monthly **Revenue Won** (`$`) over the last 12 months (`Sea Green #06D6A0`).
     - **Line Chart**: Monthly **Deals Won** (count) or cumulative/monthly trend over the last 12 months (`Cerulean #118AB2`). *(Displayed either as a paired dual-panel chart card or two distinct dedicated charts—a bar chart and a line chart—so both required chart types are unmistakably present and clear.)*
   - **Sales Funnel / Pipeline Visual**:
     - Visual stage funnel showing each stage (`New`, `Qualified`, `Proposal`, `Negotiation`, `Won`) with deal count and total value (`$`), using brand sequence: Sea Green `#06D6A0`, Marigold `#FFC145`, Coral `#F78C6B`, Cerulean `#118AB2`, plus Raspberry `#EF476F` where appropriate.
3. **Action & Activity Row (50/50 symmetric equal-height cards with vertical scroll)**:
   - Both **Open Follow-ups** and **Recent Activity** panels share an exact `50/50` split aligned with the top Bento row and a fixed matching height with a pinned header and an inner vertically scrollable list (`overflow-y: auto`), so larger backlogs never break layout symmetry.
   - **Open Follow-ups (All Upcoming & Overdue)**:
     - Lists *all* open follow-ups grouped into `Overdue` and `Upcoming` (overdue first, then earliest `follow_up_date` first).
     - Each item shows a checkbox/button to mark **Done** directly from the dashboard, activity type (`Call`/`Email`/`Note`), description, linked Contact or Deal link, and due badge (`Overdue` in Raspberry with white text if `< today`; `Due today` / date in Midnight/Cerulean if `>= today`).
   - **Recent Activity**:
     - Latest activities across all records (including automatic `Moved from X to Y` entries), newest first, with links to the associated Deal/Contact.
- **Empty states**: Each chart and list panel handles zero-data gracefully (e.g., `"No won deals in the last 12 months"`, `"No open follow-ups"` with link to Contacts/Deals).

#### Section 2: Organizations (`/organizations` and `/organizations/:id`)
- **List view**:
  - Header with title `"Organizations"` and primary `"Add organization"` button.
  - Search box (matches `name`, `industry`, `website`, `notes` case-insensitively).
  - Sortable table columns: `Name` (links to detail page), `Industry`, `Website`, `Contacts` (count), `Open Deals` (count / value), `Actions` (`Edit`, `Delete`).
  - Empty state for zero organizations (`"No organizations yet"` + `"Add organization"` button) and zero search hits (`"No matching organizations"` + `"Clear search"`).
- **Detail view (`/organizations/:id`)**:
  - Header with Organization name, industry, clickable website (if valid URL), notes, `Edit` and `Delete` buttons.
  - **Contacts** panel: linked contacts with quick `"Add contact"` (pre-fills this Organization) and row links to `/contacts/:id`.
  - **Deals** panel: linked deals with stage badge, `$value`, close date, overdue badge if applicable, quick `"Add deal"` (pre-fills this Organization), and row links to `/deals/:id`.
  - **Activity Timeline** panel: rolled-up chronological feed (newest first) from all Contacts and Deals linked to this Organization, showing a source chip (`Contact: ...` or `Deal: ...`) on each entry.

#### Section 3: Contacts (`/contacts` and `/contacts/:id`)
- **List view**:
  - Header with title `"Contacts"` and primary `"Add contact"` button.
  - Search box (matches `name`, `email`, `phone`, `job_title`, `organization name`) + **Status filter** (`All`, `Lead`, `Qualified`, `Customer`).
  - Sortable table columns: `Name` (links to `/contacts/:id`), `Status` badge, `Email`, `Phone`, `Job Title`, `Organization` (links to `/organizations/:id`, or `"Unassigned"` if unlinked), `Actions` (`Edit`, `Delete`).
  - Empty state for zero contacts and empty search/filter (`"Clear filters"`).
- **Detail view (`/contacts/:id`)**:
  - Contact summary card (name, status badge, email, phone, job title, Organization link or `"Unassigned"`, `Edit` and `Delete` buttons).
  - **Linked Deals** panel (deals where `main_contact_id == id`).
  - **Log Activity** form/modal + **Timeline** (newest first): log `note`, `call`, or `email` with `description`, `occurred_at`, and optional `follow_up_date`; toggle follow-up done, edit, or delete manual activities.

#### Section 4: Deals (`/deals` and `/deals/:id`)
- **List view**:
  - Header with title `"Deals"` and primary `"Add deal"` button.
  - Search box (matches `deal name`, `organization name`, `contact name`, `stage`).
  - Sortable table columns: `Name` (links to `/deals/:id`), `Organization` (links to `/organizations/:id` or `"Unassigned"`), `Main Contact` (links to `/contacts/:id` or `"Unassigned"`), `Stage` badge, `Value` (`$12,500`), `Probability` (`75%`), `Close Date` (with **Overdue** visual highlight in Raspberry `#EF476F` when open and `< today`), `Actions` (`Edit`, `Delete`).
  - Empty state for zero deals and empty search hits (`"Clear search"`).
- **Detail view (`/deals/:id`)**:
  - Deal header & summary card (name, stage pill, value `$12,500`, probability `%`, expected revenue `$`, close date with Overdue indicator, Organization & Main Contact links, `Edit` and `Delete` buttons).
  - **Log Activity** + **Timeline** (newest first): shows both manual activities (editable/deletable, follow-up toggleable) and read-only automatic `stage_change` entries (`"Moved from X to Y"`).

#### Section 5: Pipeline (`/pipeline`)
- **Board Header**:
  - Title `"Pipeline"` + Board Summary Metrics:
    - **Open Pipeline Value**: sum of open deals (`New`–`Negotiation`).
    - **Expected Revenue**: sum of `round(value * probability / 100)` across open deals.
    - **Open Deals Count**.
- **6 Columns Side-by-Side** (`New`, `Qualified`, `Proposal`, `Negotiation`, `Won`, `Lost`):
  - Column header shows Stage name, deal count, column total value (`$12,500`), and for the 4 open stages also shows column expected revenue (`Exp. $6,250`). Includes a compact `+` (`Add deal`) button that opens the Add Deal modal pre-set to that stage.
  - **Drag-and-Drop**:
    - Drag any card to another column (including `Won` and `Lost`) or to any position within its own or another column.
    - Dropping updates UI optimistically/immediately (board & column totals recalculate right away) and persists via `POST /api/deals/{id}/move`.
    - Card order persists across page refresh and app restart.
    - Moving to a new stage updates `probability` to the stage's default, auto-sets `close_date` to today if moving into `Won` or `Lost`, and appends a read-only `stage_change` entry to the deal timeline and dashboard recent activity.
  - **Card Content**:
    - Deal name (clickable to `/deals/:id`), Organization name (or `"Unassigned"`), Value (`$12,500` in `JetBrains Mono`), Probability (`50%`), Close date (`YYYY-MM-DD` or `MMM D`), and a distinct **Overdue** badge (Raspberry `#EF476F`, white text) + subtle card accent when open and `close_date < today` (without using a single-edge border—use a pill badge and tinted header/meta styling).

---

## 2. Visual Design & Brand System

Adheres strictly to the `brand` project skill (`.agents/skills/brand/SKILL.md`):

- **Typography** (bundled locally via `@fontsource`, no external requests):
  - UI headings & body: `Instrument Sans`
  - Subtle tagline / accent: `Instrument Serif` (e.g., subtle subtitle on Dashboard header)
  - Numbers, currency (`$12,500`), percentages (`75%`), dates (`2026-12-03`), counts: `JetBrains Mono` with `tabular-nums`
- **Palette (Light Mode)**:
  - Page background: `#F0F4F5`
  - Cards / panels / modals: `#FFFFFF`
  - Primary ink: Midnight `#073B4C`; secondary muted ink: `#456A76`
  - Primary action / positive: Sea Green `#06D6A0` (Midnight `#073B4C` button text; darkened `#047857` when used as text on white)
  - Secondary: Marigold `#FFC145` (Midnight `#073B4C` text; darkened `#926000` when used as text on white)
  - Tertiary: Coral `#F78C6B` (Midnight `#073B4C` text)
  - Information: Cerulean `#118AB2` (white `#FFFFFF` text)
  - Alert / Overdue / Destructive: Raspberry `#EF476F` (white `#FFFFFF` text)
  - Multi-series / Pipeline stages order: Sea Green (`New`), Marigold (`Qualified`), Coral (`Proposal`), Cerulean (`Negotiation`), plus Sea Green (`Won`) and muted Slate/Raspberry (`Lost`).
- **Surfaces & Rules to Avoid**:
  - Panels and cards use generous rounded corners (`12px` / `16px`) and **no outline border** (rely on `#FFFFFF` card vs `#F0F4F5` background contrast and very soft elevation shadow).
  - **Avoid** borders on one edge of panels (no left-stripe callout borders), **avoid** single-line borders at the top of the page, and **avoid** gradient fills.
- **Copy & Tone**:
  - Plain business English, short labels, no jargon, no exclamation marks (`Delete`, `Save deal`, `No open follow-ups`), money always formatted as `$12,500`.

---

## 3. Technical Architecture

### 3.1 Workspace Structure
```text
accountable/
├── package.json              # Root npm workspace + dev/test/seed scripts
├── pyproject.toml            # Python 3.12 backend dependencies (FastAPI, SQLAlchemy, etc.)
├── uv.lock                   # Locked Python deps
├── scripts/
│   └── run-dev.mjs           # Cross-platform runner starting backend + frontend cleanly
├── backend/
│   ├── app/
│   │   ├── main.py           # FastAPI app, CORS, GET /api/health, lifespan DB init/seed check
│   │   ├── config.py         # DB path resolution (ACCOUNTABLE_DB_PATH or data/accountable.db)
│   │   ├── schemas.py        # Pydantic request/response models & validation
│   │   ├── db/
│   │   │   ├── engine.py     # SQLAlchemy Core engine + SQLite pragmas
│   │   │   ├── tables.py     # SQLAlchemy Core MetaData & Table definitions + indexes
│   │   │   └── seed.py       # Realistic generic B2B sample data + idempotent/reset seeder
│   │   └── routers/          # dashboard, organizations, contacts, deals, activities (SQLAlchemy Core queries + rules)
│   └── tests/                # pytest API & business-rule tests
├── frontend/
│   ├── package.json          # React 19, Vite, TS, TanStack Table, Recharts, dnd-kit, Lucide, @fontsource
│   ├── index.html
│   └── src/
│       ├── types.ts          # API & domain interfaces
│       ├── api.ts            # Typed fetch client for /api/*
│       ├── utils.ts          # formatCurrency ($12,500), local YYYY-MM-DD/overdue helpers, stage config
│       ├── styles/           # tokens.css & global.css
│       ├── components/       # Layout, ui (badges/empty states/confirm modal), DataTable, ActivityTimeline, FormModals
│       ├── pages/            # Dashboard, Organizations, Contacts, Deals, Pipeline, Detail pages
│       └── test/             # Vitest unit/component tests
└── e2e/
    ├── playwright.config.ts  # Starts isolated backend+frontend on test ports + temp DB, uses Chrome
    └── tests/                # Full end-to-end user journey specs
```

### 3.2 Database Design (SQLAlchemy Core — No Raw SQL)
SQLite file stored at `data/accountable.db` (gitignored, created automatically on startup and seeded if empty/new). Overridden by `ACCOUNTABLE_DB_PATH` during `pytest` and Playwright runs.

Tables in `backend/app/db/tables.py`:
- `organizations`: `id`, `name`, `website`, `industry`, `notes`, `created_at`, `updated_at`
  - Unique functional index: `sa.Index("ix_organizations_name_ci", sa.func.lower(sa.func.trim(organizations.c.name)), unique=True)`
- `contacts`: `id`, `name`, `email`, `phone`, `job_title`, `organization_id` (nullable FK -> `organizations.id`), `status`, `created_at`, `updated_at`
  - Unique functional index: `sa.Index("ix_contacts_email_ci", sa.func.lower(sa.func.trim(contacts.c.email)), unique=True)`
- `deals`: `id`, `name`, `organization_id` (nullable FK -> `organizations.id`), `main_contact_id` (nullable FK -> `contacts.id`), `stage`, `value` (Integer), `probability` (Integer), `close_date` (String `YYYY-MM-DD`), `position` (Integer), `created_at`, `updated_at`
- `activities`: `id`, `kind`, `contact_id` (nullable FK -> `contacts.id`), `deal_id` (nullable FK -> `deals.id`), `description`, `occurred_at`, `follow_up_date` (nullable String `YYYY-MM-DD`), `follow_up_done` (Boolean), `is_system` (Boolean), `created_at`, `updated_at`

All queries, inserts, updates, deletes, and aggregations use SQLAlchemy Core (`select`, `insert`, `update`, `delete`, `func`) exclusively.

### 3.3 Backend API Endpoints (`/api`)
- `GET /api/health` — readiness check for startup/tests
- `GET /api/dashboard` — KPIs, 12-month won bar/line series, stage funnel, recent activity, all open follow-ups (with overdue flag)
- `GET /api/organizations`, `POST /api/organizations`, `GET /api/organizations/{id}`, `PATCH /api/organizations/{id}`, `DELETE /api/organizations/{id}`
  - Detail returns organization + linked contacts + linked deals + rolled-up timeline
- `GET /api/contacts`, `POST /api/contacts`, `GET /api/contacts/{id}`, `PATCH /api/contacts/{id}`, `DELETE /api/contacts/{id}`
  - Supports `?status=` and `?search=`; detail returns contact + organization summary + linked deals + timeline
- `GET /api/deals`, `POST /api/deals`, `GET /api/deals/{id}`, `PATCH /api/deals/{id}`, `DELETE /api/deals/{id}`
  - `POST /api/deals` inserts at `position = 0` (top of target stage column, shifting existing deals in that stage by `+1`) unless `insert_at` is specified.
  - `POST /api/deals/{id}/move` (`{ "stage": "...", "position": 0 }`) — atomically reorders source/target stage positions, updates probability if stage changed, auto-sets `close_date = today` when moving into `Won`/`Lost`, and creates read-only `stage_change` activity when stage changes.
- `POST /api/activities`, `PATCH /api/activities/{id}`, `DELETE /api/activities/{id}`
  - Rejects `PATCH` or `DELETE` with `400` if `is_system = true`.
  - Supports toggling `follow_up_done` cleanly via `PATCH`.

Validation errors return `422` (or `400`) with clear field-level messages; case-insensitive duplicates return `409 Conflict` with `"An organization with this name already exists."` / `"A contact with this email already exists."`.

### 3.4 Frontend Libraries & Vite Dev Proxy
- **React + TypeScript + Vite** (`frontend/`), proxying `/api` to FastAPI (`http://127.0.0.1:8000` in dev, configurable via env var for E2E).
- **Mature libraries** per `docs/TECH_STACK.md`:
  - `@tanstack/react-table` for sortable, searchable tables
  - `recharts` for the Dashboard line chart, bar chart, and funnel/pipeline visual
  - `@dnd-kit/core` + `@dnd-kit/sortable` for Pipeline drag-and-drop across columns and exact vertical slot placement
  - `react-router-dom` for client routing
  - `lucide-react` for clean icons
  - `@fontsource/instrument-sans`, `@fontsource/instrument-serif`, `@fontsource/jetbrains-mono` for local offline fonts

### 3.5 Root Scripts (`package.json`)
- `npm run dev`: Runs a single cross-platform Node orchestrator starting FastAPI (`uv run uvicorn ...`) and Vite (`npm --workspace=frontend run dev`), shutting both down cleanly on exit.
- `npm run seed`: Runs `uv run python -m backend.app.db.seed --reset` to wipe and re-populate `data/accountable.db` with the generic B2B sample dataset.
- `npm test`: Runs backend `pytest`, frontend `vitest run`, and Playwright `e2e` tests sequentially, exiting non-zero if any suite fails.

---

## 4. Sample Data Design
Seeded automatically when the database is empty and on `npm run seed`:
- **8–10 Organizations** across varied B2B industries (e.g., Manufacturing, Logistics, SaaS, Healthcare Ops, Financial Services, Renewable Energy, Retail Tech, Architecture).
- **16–20 Contacts** distributed across `lead`, `qualified`, and `customer`, all linked to Organizations.
- **20–24 Deals** spanning all 6 stages (`New`, `Qualified`, `Proposal`, `Negotiation`, `Won`, `Lost`):
  - `Won` and `Lost` deals spread across the past 12 calendar months so the 12-month Dashboard charts look rich and realistic.
  - Open deals across all 4 active stages with upcoming close dates over the next 1–4 months, plus **2–3 overdue open deals** (`close_date < today`) so overdue highlighting is immediately visible.
  - At least one deal with a manually customized probability so preservation vs stage-change behavior is testable.
- **30+ Activities** (`note`, `call`, `email`, plus historical `stage_change` entries) across Contacts and Deals, including **overdue follow-ups** (`< today`), **due-today/upcoming follow-ups**, and completed follow-ups.

---

## 5. Verification Plan
1. **Backend (`pytest`)**:
   - CRUD + search/filter/sort + case-insensitive duplicate rejection (`409`).
   - Required Organization/Main Contact checks on create/edit, plus Organization/Contact deletion unlinking and Activity cleanup.
   - Deal stage probability defaults, manual probability preservation, auto-`close_date` on `Won`/`Lost`, keep `close_date` when reopened, top-of-column insert, cross-column & same-column `move` persistence, and read-only `stage_change` entry enforcement.
   - Organization rolled-up timeline & Dashboard calculation accuracy against seeded/mutated data.
2. **Frontend (`vitest`)**:
   - `$12,500` whole-dollar currency formatter, local-date overdue predicate (`< today`), table search/sort/status filtering, empty-state rendering, and form validation.
3. **End-to-End (`@playwright/test` in Google Chrome)**:
   - Runs against a dedicated temporary SQLite DB so dev data is untouched.
   - Verifies zero external network requests (offline font bundling) and zero `console.error` / `pageerror` across every route at `1280x800` and `1440x900` (including no unintended horizontal page scroll).
   - Exercises the full salesperson workflow: Dashboard charts & follow-up completion, Organization/Contact/Deal create/search/sort/edit/duplicate-check/delete-confirmation/unlink, Contact status filter, rolled-up Organization timeline, Pipeline drag-and-drop across columns (including `Won`/`Lost`) and reordering within a column + reload persistence, adding a deal directly in a column, and verifying Dashboard metrics update.
4. **Manual Visual Check**:
   - Inspect every screen by eye in Chrome after E2E passes to verify typography, brand colors, contrast, card alignment at 1280px+, chart clarity, and empty states.
