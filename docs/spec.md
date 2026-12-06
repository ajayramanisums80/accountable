# Accountable — Product Specification & Design

This document is the authoritative specification of Accountable as it currently exists: the problem it solves, user-facing behavior, visual design system, data model, API surface, and architecture.

---

## 1. Problem & Product Overview

### 1.1 Problem Statement
Small businesses routinely track customers and sales across scattered spreadsheets, email inboxes, and memory. Without a single place to look, nobody can see at a glance which companies the business deals with, who the key contacts are, what sits in the sales pipeline, what happened last with a customer, or what needs doing next.

### 1.2 Product Purpose & Target User
Accountable is a single-user B2B sales CRM running locally on the user's own computer (and the foundation for a broader business management system). It is built for one B2B salesperson selling products or services to other companies, providing the core CRM workflow without needing internet access or external services.

### 1.3 Scope, Environment & Constraints
- **Local & Offline**: Runs locally on macOS, Linux, and Windows with Node.js (24+, 26 LTS), Python 3.12, and `uv`. All UI fonts (`Instrument Sans`, `Instrument Serif`, `JetBrains Mono`) are self-hosted via `@fontsource` packages so the running app makes zero external network requests.
- **Persistent Local Storage**: Stores all data in a local SQLite database (`data/accountable.db` by default, or `ACCOUNTABLE_DB_PATH` when overridden for tests). An empty database is automatically populated on startup with generic B2B sample data, and `npm run seed` resets the database to that clean sample state.
- **Desktop Browsers**: Targets current desktop Chrome, Safari, and Edge at `1280px+` widths in both light mode (default) and dark mode without unintended horizontal page scroll. Theme selection persists in browser `localStorage` and applies before first paint without flash.
- **Currency & Dates**: Monetary values are non-negative whole US dollars formatted as `$12,500`. `close_date` and `follow_up_date` are stored as local `YYYY-MM-DD` dates and evaluated against local system dates (`datetime.date.today()` on the backend, local `Date` in the browser) so overdue checks match the user's clock.
- **Explicitly Out of Scope in the Current Version**:
  - User sign-in, user accounts, multi-user workspaces, or user-attributed audit logs
  - Remote/hosted cloud deployment
  - Mobile/phone layouts, or automatically following the device's own dark mode setting
  - AI features, or email, calendar, and phone integrations
  - Non-USD currencies
  - Reports beyond the Dashboard, tags, custom fields, customizable pipeline stages, or data import/export

---

## 2. Architecture & Design Decisions

1. **Six Pipeline columns side-by-side at 1280px**:
   - The layout uses a compact floating top navigation bar rather than a left sidebar, giving the Pipeline board up to `1248px` container width (~`195px` per stage column) so all six stages (`New`, `Qualified`, `Proposal`, `Negotiation`, `Won`, `Lost`) sit side-by-side cleanly at `1280px+`. Horizontal board-only scrolling applies only below `1280px`.
2. **Theme contrast & centralized color tokens**:
   - All UI, chart, dialog, and message colors live in `frontend/src/styles/tokens.css` (`:root` for light mode and `[data-theme="dark"]` for dark mode) without scattered overrides.
   - Sea Green (`#06D6A0`), Marigold (`#FFC145`), and Coral (`#F78C6B`) are used as fills with Midnight (`#073B4C`) text or as chart/stage accents. On light surfaces, small text and badges use darkened accessible tokens (`--sea-text: #047857`, `--marigold-text: #8F5E00`, `--coral-text: #B4421F`, `--cerulean-text: #0B6583`, `--alert-text: #9F1239`).
   - On dark surfaces (`#0B252E` canvas, `#11323F` panels and cards, `#E3ECEF` primary ink, `#173E4E` / `#194454` nested surfaces, and calmed `#B9274E` solid alert/danger buttons), small text and accent tokens are lightened (`--sea-text: #5CE8C1`, `--marigold-text: #FFD97D`, `--coral-text: #FFB096`, `--cerulean-text: #72D3F2`, `--alert-text: #FF9DB3`) to maintain WCAG AA contrast while keeping every card borderless.
3. **Offline fonts**:
   - Font packages `@fontsource/instrument-sans`, `@fontsource/instrument-serif`, and `@fontsource/jetbrains-mono` are bundled into the frontend build, eliminating all requests to external font CDNs.
4. **Case-insensitive uniqueness with nullable unlinking on delete**:
   - Organization `name` and Contact `email` enforce trimmed, case-insensitive uniqueness in SQLite via functional unique indexes (`sa.func.lower(sa.func.trim(col))`) and pre-checks returning `409 Conflict`.
   - `contacts.organization_id`, `deals.organization_id`, and `deals.main_contact_id` are nullable at the database schema level (`ON DELETE SET NULL`) so deleting an Organization or Contact unlinks dependent records rather than blocking or cascading deletes, while API create and update validation still requires these links when saving a Contact or Deal.
5. **Atomic Pipeline moves & contiguous card ordering**:
   - Deals maintain a 0-indexed integer `position` within their `stage`. Drag-and-drop transitions call `POST /api/deals/{id}/move` inside a single database transaction that reindexes positions in both source and target stages, updates stage default probability on stage change, sets `close_date = today` on entering `Won`/`Lost`, and emits a read-only `stage_change` activity entry. The frontend serializes rapid consecutive moves (`moveQueueRef`) and rolls back on API failure while retaining the error banner.
6. **Cross-platform lifecycle & isolated testing**:
   - Root npm scripts orchestrate backend (`uvicorn`), frontend (`vite`), seeding, and test suites identically on macOS, Linux, and Windows. `scripts/run-dev.mjs` keeps default process attachment so test runners (`webServer`) terminate cleanly while propagating non-zero exit codes when either child fails.

---

## 3. Navigation & Global Shell

- **Floating Header (`Layout.tsx`)**:
  - Sits directly over the page canvas (`#F0F4F5` in light mode, `#0B252E` in dark mode; transparent outer bar, max width `1248px`, three-column grid):
    - **Left**: `Accountable` wordmark (`Instrument Sans` bold) + `Sales workspace` subtitle (`Instrument Serif`).
    - **Center**: Floating `--bg-card` segmented pill (`.seg-nav`, rounded pill with soft shadow) containing the five primary routes:
      1. **Dashboard** (`/`) — default landing page
      2. **Organizations** (`/organizations`)
      3. **Contacts** (`/contacts`)
      4. **Deals** (`/deals`)
      5. **Pipeline** (`/pipeline`)
    - **Right (`.topbar-actions`)**: Theme toggle pill button (`"Dark mode"` with moon icon when light; `"Light mode"` with sun icon when dark) placed beside the page-level primary action slot (`View pipeline` on Dashboard; `Add organization`, `Add contact`, `Add deal` on list views).
  - Unknown routes redirect to `/`.

---

## 4. Record Schemas, Validation & Lifecycle Rules

### Global API Validation Rules
- All entity IDs and path parameters must be positive 64-bit signed integers (`1` through `2^63 - 1`, `SqliteId` / `PathId`).
- Integer dollar values (`NonNegInt`) and card positions must be between `0` and `2^63 - 1`.
- Partial `PATCH` payloads reject explicit `null` values on required scalar and foreign-key fields (`422`), preventing accidental clearing of required attributes.
- Text length caps: `name` `<= 255`, `website` `<= 500` (enforced after `https://` normalization), `industry` `<= 255`, `email` `<= 320`, `phone` `<= 64`, `job_title` `<= 255`, `notes` and `description` `<= 10000`.
- Validation failures return `422` (or `400` for disallowed system activity mutation) with clear human-readable messages; duplicate names/emails return `409 Conflict`.

### 4.1 Organization
| Field | Type | Rules |
|---|---|---|
| `id` | Integer PK | Auto-generated |
| `name` | String(255) | **Required**, trimmed, **unique case-insensitively** (`409`: `"An organization with this name already exists."`) |
| `website` | String(500) | Optional; accepts `http://`, `https://`, or domain name (`https://` prepended if omitted), no whitespace, valid hostname, normalized length `<= 500` |
| `industry` | String(255) | Optional, trimmed |
| `notes` | Text | Optional (`<= 10000` chars), trimmed |
| `contacts_count` | Integer (computed) | Number of linked Contacts |
| `deals_count` | Integer (computed) | Total number of linked Deals (used in delete confirmation) |
| `open_deals_count` | Integer (computed) | Count of linked Deals not in `Won` or `Lost` |
| `open_deals_value` | Integer (computed) | Sum of `value` across open linked Deals |
| `created_at` | DateTime | Local ISO-8601 timestamp (`YYYY-MM-DDTHH:MM:SS`) |
| `updated_at` | DateTime | Local ISO-8601 timestamp |

- **Delete behavior**: Confirmation dialog states exact counts: `"Deleting this organization will unlink N contact(s) and M deal(s) (they will remain without an organization)."` Deleting sets `organization_id = NULL` on all linked Contacts and Deals in one transaction.

### 4.2 Contact
| Field | Type | Rules |
|---|---|---|
| `id` | Integer PK | Auto-generated |
| `name` | String(255) | **Required**, trimmed |
| `email` | String(320) | **Required**, valid email format (`email-validator`, deliverability check disabled), trimmed, **unique case-insensitively** (`409`: `"A contact with this email already exists."`) |
| `phone` | String(64) | Optional, trimmed |
| `job_title` | String(255) | Optional, trimmed |
| `organization_id` | Integer FK (nullable in DB) | **Required on create and update** (unless already linked and omitted in `PATCH`); must reference an existing Organization |
| `organization_name` | String (computed) | Name of linked Organization, or `null` when unlinked |
| `status` | Enum | **Required**: `lead`, `qualified`, or `customer` (default `lead`) |
| `deals_count` | Integer (computed) | Number of Deals where `main_contact_id == id` |
| `activities_count` | Integer (computed) | Number of Activities where `contact_id == id` |
| `created_at` | DateTime | Local ISO-8601 timestamp |
| `updated_at` | DateTime | Local ISO-8601 timestamp |

- **Leads**: A lead is a Contact with `status = "lead"`; there is no separate Leads model or route.
- **Delete behavior**: Confirmation dialog states exact counts: `"Deleting this contact will permanently delete N activity/activities and unlink them from M deal(s)."` Deleting deletes all Activities with `contact_id = id` and sets `main_contact_id = NULL` on linked Deals.

### 4.3 Deal
| Field | Type | Rules |
|---|---|---|
| `id` | Integer PK | Auto-generated |
| `name` | String(255) | **Required**, trimmed |
| `organization_id` | Integer FK (nullable in DB) | **Required on create and update**; must reference an existing Organization |
| `organization_name` | String (computed) | Name of linked Organization, or `null` when unlinked |
| `main_contact_id` | Integer FK (nullable in DB) | **Required on create and update**; Contact must exist and belong to the selected `organization_id` |
| `main_contact_name` | String (computed) | Name of linked Main Contact, or `null` when unlinked |
| `stage` | Enum | **Required**: `New`, `Qualified`, `Proposal`, `Negotiation`, `Won`, `Lost` (default `New`) |
| `value` | Integer | **Required**: non-negative whole US dollars (`0` to `2^63 - 1`, displayed as `$12,500`) |
| `probability` | Integer | `0`–`100` (defaults to stage default on create unless manually supplied; non-null required when updating without a stage change) |
| `expected_revenue` | Integer (computed) | `round(value * probability / 100)` |
| `close_date` | Date (`YYYY-MM-DD`) | **Required on create and update**; validated as a real calendar date |
| `is_overdue` | Boolean (computed) | `true` when `stage` not in `{"Won", "Lost"}` and `close_date < today` (local date) |
| `position` | Integer | Contiguous 0-based ordering index within `stage` (`0` = top of column) |
| `activities_count` | Integer (computed) | Number of Activities linked to the Deal |
| `created_at` | DateTime | Local ISO-8601 timestamp |
| `updated_at` | DateTime | Local ISO-8601 timestamp |

- **Default Stage Probabilities**:
  - `New`: `10%`
  - `Qualified`: `25%`
  - `Proposal`: `50%`
  - `Negotiation`: `75%`
  - `Won`: `100%`
  - `Lost`: `0%`
- **Stage, Probability, Position & Close Date Rules**:
  - Creating a deal places it at `position = 0` (top of its stage column, shifting existing deals down by `+1`) unless an `insert_at` index is passed (`0..len`).
  - Moving a deal via `POST /api/deals/{id}/move` within the same stage updates its `position` cleanly and reindexes all cards in that column.
  - Moving or editing a deal into a **different stage**:
    - Resets `probability` to the new stage's default (`move` always uses default; `PATCH` uses new default unless an explicit non-null `probability` was supplied in the same `PATCH`).
    - Automatically sets `close_date` to today's local date (`YYYY-MM-DD`) when entering `Won` or `Lost` (unless `close_date` was explicitly changed in the same `PATCH`). Moving out of `Won`/`Lost` back to an open stage keeps its `close_date` unchanged.
    - Reindexes the source stage contiguously, places the deal at `target_pos` (`move`) or `position = 0` (`PATCH`), and shifts target stage cards accordingly.
    - Inserts a read-only `stage_change` Activity with `description = "Moved from {old_stage} to {new_stage}"` and `occurred_at = now`.
  - Editing a deal without changing its stage preserves a manually set `probability` (and rejects `"probability": null` with `422`).
- **Delete behavior**: Confirmation dialog states: `"Deleting this deal will permanently delete N activity/activities."` Deleting removes all Activities with `deal_id = id`, deletes the Deal, and reindexes remaining Deals in the same stage contiguously.

### 4.4 Activity
| Field | Type | Rules |
|---|---|---|
| `id` | Integer PK | Auto-generated |
| `kind` | Enum | Manual create/edit: `note`, `call`, or `email`. System entries: `stage_change` |
| `contact_id` | Integer FK (nullable) | Optional FK to `contacts.id` (`ON DELETE CASCADE`) |
| `contact_name` | String (computed) | Linked Contact name if present |
| `deal_id` | Integer FK (nullable) | Optional FK to `deals.id` (`ON DELETE CASCADE`) |
| `deal_name` | String (computed) | Linked Deal name if present |
| `description` | Text | **Required**, trimmed (`<= 10000` chars) |
| `occurred_at` | DateTime | **Required**, valid ISO-8601 timestamp normalized to local naive `YYYY-MM-DDTHH:MM:SS` |
| `follow_up_date` | Date (`YYYY-MM-DD`) | Optional (`null` clears follow-up and forces `follow_up_done = false`; always `null` for `stage_change`) |
| `follow_up_done` | Boolean | Default `false`; ignored/forced `false` when `follow_up_date` is `null` |
| `is_follow_up_overdue` | Boolean (computed) | `true` when `follow_up_date` is set, `follow_up_done = false`, and `follow_up_date < today` (local date) |
| `is_system` | Boolean | `true` for `stage_change`, `false` for manual `note`/`call`/`email` |
| `source_label` | String (computed) | `"Contact: <name>"` or `"Deal: <name>"` when returned in Organization roll-up timelines |
| `created_at` | DateTime | Local ISO-8601 timestamp |
| `updated_at` | DateTime | Local ISO-8601 timestamp |

- **Business Rules**:
  - Every activity must link to at least one of `contact_id` or `deal_id`.
  - Manual activities (`is_system = false`) can be logged from Contact or Deal pages (not directly on Organizations), edited, marked done/undone on follow-ups, and deleted with confirmation (`"Deleting this activity will remove it permanently."`).
  - System stage-change entries (`is_system = true`) cannot be edited or deleted (`PATCH` / `DELETE` reject with `400`).
  - **Timelines** sort newest first by `occurred_at DESC, id DESC`. Organization detail pages roll up all activities belonging to any Contact or Deal linked to that Organization, deduplicated and annotated with `source_label`.
  - **Open Follow-ups**: All activities where `follow_up_date IS NOT NULL AND follow_up_done = false`. Sorted overdue first, then ascending `follow_up_date`, then `id`.

---

## 5. Section Specifications

### 5.1 Dashboard (`/`)
Landing page (`Sales overview`) presenting the full sales snapshot at a glance, with a `View pipeline` header button:
1. **Top 50/50 Bento Row**:
   - **Left — Open Sales Pipeline & Stage Funnel Card**: Displays hero total `open_pipeline_value` (`$`), open deal count (`N open`), a proportional horizontal stacked bar of funnel stages (`New`, `Qualified`, `Proposal`, `Negotiation`, `Won`), and per-stage rows showing color dot, stage name, horizontal progress bar, deal count, and `$value`.
   - **Right — 2×2 KPI Grid**:
     - `Expected revenue`: weighted sum `round(value * probability / 100)` across open deals (`$`).
     - `Won (12 Mo)`: sum of `value` across `Won` deals with `close_date` in the trailing 12 calendar months + Sea Green `N won` pill.
     - `Active deals`: open deal count + link to `/deals`.
     - `Open follow-ups`: open follow-up count + Raspberry `N overdue` pill when overdue count `> 0` (or Sea Green `All on track` when `0`).
2. **Middle Row — Combined 12-Month Performance Chart (`Won revenue and deal count`)**:
   - Full-width `Recharts` `ComposedChart` across the trailing 12 calendar months combining:
     - **Bar Chart**: Monthly `Revenue won ($)` (`--sea` `#06D6A0` bars, left `$` axis).
     - **Line Chart**: Monthly `Deals won (count)` (`--chart-line`, `#118AB2` light / `#3BB8E3` dark, linear `<Line type="linear">` with `--bg-card`/`--chart-line` dots, right integer axis).
   - Gridlines, axis ticks, and the interactive tooltip follow theme tokens (`--bg-card`, `--ink`, `--sea-text`, `--chart-line-text`) and display month, formatted `$` revenue, and deal count. Shows an empty state with an `Open pipeline` button when `won_last_12_months_count === 0`.
3. **Bottom 50/50 Action & Activity Row (equal-height scrollable cards)**:
   - **Follow-ups**: Lists all open follow-ups grouped into `Overdue` and `Upcoming`, with a Raspberry overdue pill in the header when applicable. Each row has a hollow circular check button (highlighted on hover/focus) to mark the follow-up done directly from the Dashboard, activity kind badge, description, linked Contact/Deal link, and `Overdue` / date badge (`Due today` when equal to today). Shows empty state when none are open.
   - **Recent activity**: Shows a Sea Green `{count} latest` badge and a hairline-divided feed of up to 25 latest activities (manual logs and automatic `Moved from X to Y` entries), newest first, with links to the linked Deal/Contact.

### 5.2 Organizations (`/organizations` & `/organizations/:id`)
- **List view**: Header `"Organizations"` + `"Add organization"` button. Search box matching `name`, `industry`, `website`, and `notes` case-insensitively (with wildcard escaping and `AbortController` race cancellation). Sortable TanStack Table columns: `Name` (links to `/organizations/:id`), `Industry`, `Website` (external `http(s)` link with `rel="noopener noreferrer"`), `Contacts`, `Open deals` (`count ($value)`), `Actions` (`Edit`, `Delete`). Handles zero-data and zero-search-match empty states.
- **Detail view (`/organizations/:id`)**: Header with Organization name, `Edit`, and `Delete`; 4-tile summary bar (`Industry`, `Website`, `Contacts`, `Open deals value`) plus `Notes`; linked **Contacts** panel with quick `Add contact` (pre-fills this organization); linked **Deals** panel with quick `Add deal` (pre-fills this organization, disabled when the organization has zero contacts); and **Activity Timeline** rolling up activities from its contacts and deals with `Contact: ...` / `Deal: ...` chips. Invalid route IDs (`parsePositiveId`) render a clear error state without calling the API.

### 5.3 Contacts (`/contacts` & `/contacts/:id`)
- **List view**: Header `"Contacts"` + `"Add contact"` button (disabled when no organizations exist). Search box matching `name`, `email`, `phone`, `job_title`, or linked `organization_name`, paired with a **Status filter** (`All`, `Lead`, `Qualified`, `Customer`). Sortable columns: `Name` (links to `/contacts/:id`), `Status` badge, `Email`, `Phone`, `Job title`, `Organization` (links to `/organizations/:id` or `"Unassigned"`), `Actions` (`Edit`, `Delete`). Form modal starts with an empty organization selector (`""`) on create when unassigned.
- **Detail view (`/contacts/:id`)**: Summary card (`Status`, `Email`, `Phone`, `Job title`, `Organization` link or `"Unassigned"`, `Edit`, `Delete`), **Linked Deals** panel (`main_contact_id == id`), **Log activity** button/modal (`note`, `call`, `email`, `description`, local `occurred_at`, optional `follow_up_date`), and chronological **Timeline** allowing follow-up completion toggling, editing, and deleting manual activities.

### 5.4 Deals (`/deals` & `/deals/:id`)
- **List view**: Header `"Deals"` + `"Add deal"` button (disabled when no organizations or contacts exist). Search box matching deal `name`, `organization_name`, `main_contact_name`, or `stage`. Sortable columns: `Name` (links to `/deals/:id`), `Organization` (link or `"Unassigned"`), `Main contact` (link or `"Unassigned"`), `Stage` badge, `Value` (`$12,500`), `Probability` (`75%`), `Close date` (`--overdue-text` `#EF476F` light / `#FF9DB3` dark + `Overdue` pill when overdue), `Actions` (`Edit`, `Delete`). Deal modal dynamically filters contacts by selected organization and resets probability to the new stage default unless manually overridden.
- **Detail view (`/deals/:id`)**: Summary card (stage badge, value, probability, expected revenue, close date with `Overdue` indicator, links to Organization and Main Contact, `Edit`, `Delete`), **Log activity** modal, and **Timeline** displaying both manual activities and read-only system `stage_change` entries (`"Moved from X to Y"` with a lock/system indicator and no edit/delete buttons).

### 5.5 Pipeline (`/pipeline`)
- **Header**: `"Pipeline"` title + live board totals: `Open pipeline` (`$`), `Expected revenue` (`$`), and `Open deals` (count).
- **6-Column Board (`New`, `Qualified`, `Proposal`, `Negotiation`, `Won`, `Lost`)**:
  - Columns share equal tracks side-by-side at `1280px+`.
  - Each `StageColumn` header has a colored top bar (`--sea`, `--marigold`, `--coral`, `--cerulean`, `--stage-won`, `--raspberry`), `{stage} {count}`, a `+` button (`Add deal to {stage}`, disabled when no organizations/contacts exist) that opens `DealModal` pre-set to that stage, and the column financial summary (`totalValue` + `Exp. $expectedRevenue` on open stages or `Closed` on `Won`/`Lost`).
- **Drag-and-Drop (`@dnd-kit/core` + `@dnd-kit/sortable`)**:
  - Cards can be dragged via pointer or keyboard sensors to another column or to any vertical position inside the same or another column, with `<DragOverlay>` preview and `onDragCancel` cleanup.
  - Dropping updates board and column totals immediately via `applyOptimisticMove`, persists atomically through serialized `POST /api/deals/{id}/move` requests, and preserves card order across refreshes and restarts. Failed moves reload from the server and display the preserved error banner.
- **Pipeline Card Anatomy**: Full-width deal name link (`/deals/:id`), organization name (or `"Unassigned"`), `$value` + `probability%` (highlighted in a Sea Green pill when `100%` on `Won`), and short `close_date` (`MMM D`) + Raspberry `Overdue` badge (plus subtle `--bg-overdue` surface tint when overdue).

---

## 6. Visual Design & Brand System

Defined in `frontend/src/styles/tokens.css`, `frontend/src/styles/global.css`, and `.agents/skills/brand/SKILL.md`:

- **Typography** (`@fontsource`, 100% self-hosted):
  - UI & headings: `Instrument Sans`
  - Subtle tagline accent (`Sales workspace`): `Instrument Serif`
  - Currency, percentages, dates, counts: `JetBrains Mono` with `tabular-nums`
- **Light Mode Palette (`:root` in `tokens.css`, default)**:
  - Page canvas: `--bg-page: #F0F4F5`
  - Card / panel / modal surface: `--bg-card: #FFFFFF`
  - Nested / alternate surface: `--bg-alt: #F6F9FA`; overdue card / error surface: `--bg-overdue: #FFF1F4`
  - Primary ink: `--ink: #073B4C` (Midnight); muted: `--ink-muted: #496A75`; subtle: `--ink-subtle: #6E8C96`
  - Small-text accessible tokens: `--sea-text: #047857`, `--marigold-text: #8F5E00`, `--coral-text: #B4421F`, `--cerulean-text: #0B6583`, `--alert-text: #9F1239`
- **Dark Mode Palette (`[data-theme="dark"]` in `tokens.css`, remembered in `localStorage`)**:
  - Page canvas: `--bg-page: #0B252E`
  - Card / panel / modal surface: `--bg-card: #11323F`
  - Nested / alternate surfaces: lifted dark slate-teal tones (`--bg-alt: #173E4E`, hover/system `#1C4859`, active filter `#1E4B5C`, Pipeline cards `--pcard-bg: #194454` across `#11323F`/`#143846` stage columns) so nested cards, KPI tiles, inputs, and tracks stay distinct without outlines; dark rose `--bg-overdue: #381824`
  - Primary ink: `--ink: #E3ECEF` (Light Sea Mist); muted: `--ink-muted: #B4C8D0`; subtle: `--ink-subtle: #9BB5BF`
  - Lightened text tokens: `--sea-text: #5CE8C1`, `--marigold-text: #FFD97D`, `--coral-text: #FFB096`, `--cerulean-text: #72D3F2`, `--alert-text: #FF9DB3`
  - Solid danger / alert buttons & pills: `--btn-danger-bg: #B9274E` and `--pill-alert-bg: #B9274E` (white text on fill); chart line `--chart-line: #3BB8E3`
- **Brand Fill Accents (light-mode defaults / shared)**:
  - Primary positive / Sea Green: `--sea: #06D6A0` (Midnight `#073B4C` text on fill)
  - Secondary / Marigold: `--marigold: #FFC145` (Midnight `#073B4C` text on fill)
  - Tertiary / Coral: `--coral: #F78C6B`
  - Info / Cerulean: `--cerulean: #118AB2` (light mode, white text on fill) / `#3BB8E3` (dark mode accent for `Negotiation` bar/dot, focus outlines, and `--chart-line`)
  - Alert / Overdue / Destructive / Lost bar: `--raspberry: #EF476F` (`#B9274E` danger/alert solid fill in dark mode for `>= 6:1` white-text contrast)
- **Surfaces, Controls & Form Modals**:
  - Borderless cards with `10px` / `14px` / `18px` rounded corners and soft shadows (`0 3px 14px rgba(7, 59, 76, 0.05)` in light mode, `0 4px 16px rgba(4, 16, 22, 0.28)` in dark mode), without outline strokes, single-edge stripe borders, top page border lines, or over-used gradient fills.
  - Dialogs, error/validation messages, charts, scrollbars, and native form inputs (`color-scheme`) follow the active theme. Modals support Escape/backdrop closing except when `disableClose` (`busy` / saving) is active.
- **Copy & Tone**: Plain business English, short labels, no exclamation marks (`Delete`, `Save deal`, `No open follow-ups`), money formatted `$12,500`.

---

## 7. Technical Architecture & File Map

### 7.1 Workspace Structure
```text
accountable/
├── package.json                  # Root workspaces & scripts: dev, seed, test, test:backend, test:frontend, test:e2e
├── pyproject.toml                # Python 3.12 dependencies (FastAPI, SQLAlchemy, uvicorn, email-validator, pytest)
├── uv.lock                       # Locked Python dependencies
├── scripts/
│   └── run-dev.mjs               # Cross-platform launcher for FastAPI + Vite dev servers
├── backend/
│   ├── app/
│   │   ├── main.py               # FastAPI app, dynamic local CORS, GET /api/health, lifespan init/seed
│   │   ├── config.py             # ACCOUNTABLE_DB_PATH / data/accountable.db resolution & CORS origins
│   │   ├── schemas.py            # Pydantic request/response models, bounds & domain validators
│   │   ├── db/
│   │   │   ├── engine.py         # SQLAlchemy Core engine cache & SQLite PRAGMA foreign_keys=ON
│   │   │   ├── tables.py         # SQLAlchemy Core tables & functional/composite indexes
│   │   │   └── seed.py           # Realistic generic B2B sample dataset & CLI reset (--reset)
│   │   └── routers/              # Shared helpers (__init__.py), dashboard, organizations, contacts, deals, activities
│   └── tests/                    # pytest API & business-rule suite
├── frontend/
│   ├── package.json              # React 19, TypeScript, Vite, TanStack Table, Recharts, dnd-kit, Lucide, @fontsource
│   ├── vite.config.ts            # Proxies /api to local FastAPI backend + Vitest jsdom config
│   └── src/
│       ├── App.tsx               # Client router & catch-all redirect to /
│       ├── types.ts              # Shared TypeScript interfaces matching API responses
│       ├── api.ts                # Typed fetch wrapper with AbortSignal support
│       ├── utils.ts              # formatCurrency, local date/overdue helpers, STAGE_META, parsePositiveId, isAbortError
│       ├── theme.ts              # Light/dark theme state, localStorage persistence, useTheme hook
│       ├── styles/               # tokens.css (:root + [data-theme="dark"]) & global.css
│       ├── components/           # Layout, ui (Modal, ConfirmDialog, EmptyState, badges), DataTable, ActivityTimeline, FormModals
│       ├── pages/                # Dashboard, Organizations, Contacts, Deals, Pipeline, and Detail pages
│       └── test/                 # Vitest unit & component tests
└── e2e/
    ├── playwright.config.ts      # Starts isolated backend + Vite on E2E ports with temp DB, uses Chrome
    └── tests/                    # Full end-to-end Playwright specs
```

### 7.2 Backend HTTP API (`/api`)
- `GET /api/health` — Readiness check (`{"status": "ok"}`).
- `GET /api/dashboard` — Today's local ISO date, KPI metrics, 5-stage funnel (`New`–`Won`), trailing 12-month won bar/line series, open follow-ups, and up to 25 recent activities.
- `GET /api/organizations` (`?search=`), `POST /api/organizations`, `GET /api/organizations/{org_id}`, `PATCH /api/organizations/{org_id}`, `DELETE /api/organizations/{org_id}`.
- `GET /api/contacts` (`?status=`, `?search=`), `POST /api/contacts`, `GET /api/contacts/{contact_id}`, `PATCH /api/contacts/{contact_id}`, `DELETE /api/contacts/{contact_id}`.
- `GET /api/deals` (`?search=`, `?stage=`), `POST /api/deals`, `GET /api/deals/{deal_id}`, `PATCH /api/deals/{deal_id}`, `POST /api/deals/{deal_id}/move`, `DELETE /api/deals/{deal_id}`.
- `POST /api/activities`, `PATCH /api/activities/{activity_id}`, `DELETE /api/activities/{activity_id}`.

### 7.3 Root Commands (`package.json`)
- `npm run dev`: Starts FastAPI (`uv run uvicorn backend.app.main:app --host 127.0.0.1 --port 8000`) and Vite (`npm --workspace=frontend run dev`) together via `scripts/run-dev.mjs`.
- `npm run seed`: Executes `uv run python -m backend.app.db.seed --reset` to wipe and re-seed `data/accountable.db`.
- `npm test`: Runs `npm run test:backend && npm run test:frontend && npm run test:e2e`, failing fast if any suite fails.

---

## 8. Sample Data & Verification

### 8.1 Built-in Sample Dataset (`backend/app/db/seed.py`)
Auto-seeded when all core tables are empty (or on `npm run seed`):
- **9 Organizations** across varied B2B industries (Manufacturing, Logistics, SaaS, Healthcare Ops, Financial Services, Renewable Energy, Retail Tech, Architecture, Robotics).
- **18 Contacts** across `lead`, `qualified`, and `customer`.
- **22 Deals** spanning all 6 stages (`New`, `Qualified`, `Proposal`, `Negotiation`, `Won`, `Lost`), including closed deals spread over the last 12 calendar months, upcoming open deals, overdue open deals (`close_date < today`), and manually adjusted deal probabilities.
- **32 Activities** (`note`, `call`, `email`, and historical `stage_change` entries) including overdue, due-today, upcoming, and completed follow-ups.

### 8.2 Automated Verification
- **Backend (`uv run pytest`)**: Tests organization/contact uniqueness, deletion/unlinking rules, SQLite bounds/null validation, wildcard search escaping, deal probability/close-date/reordering rules, read-only system entries, rolled-up timelines, and dashboard calculations against temporary SQLite databases.
- **Frontend (`vitest run`)**: Tests currency/local-date/abort helpers, theme persistence & toggle state, sortable/searchable `DataTable`, modal validation & submission locking, activity timeline controls, dashboard rendering, and detail/pipeline edge cases.
- **End-to-End (`npx playwright test -c e2e/playwright.config.ts`)**: Launches the full stack in Chrome against an isolated temporary SQLite database and verifies zero external network requests, zero console/page errors, clean `1280x800` / `1440x900` layouts without unintended horizontal scroll, light/dark mode toggling and reload persistence, restart persistence, full CRUD & unlink/delete flows, activity/follow-up tracking, and Pipeline drag-and-drop moves & reordering.
