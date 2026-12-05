# Plan: dark mode

## Files that change

- [frontend/index.html](../../../frontend/index.html): Inline synchronous script in `<head>` to read `localStorage` before first paint and set `data-theme="dark"` on `<html>` only when `"dark"` was saved, ensuring dark mode loads with zero flash while defaulting to light mode.
- [frontend/src/styles/tokens.css](../../../frontend/src/styles/tokens.css): Keep all existing `:root` light-mode values exact and add semantic tokens for every currently hardcoded or mode-dependent color (`--btn-secondary-bg`, `--btn-secondary-hover-bg`, `--btn-dark-bg`, `--btn-dark-ink`, `--btn-danger-bg`, `--pill-alert-bg`, `--filter-tray-bg`, `--filter-active-bg`, `--track-even-bg`, `--pcard-bg`, `--pcard-alt-bg`, `--cerulean-text: #0B6583`, `--alert-text: #9F1239`, `--overdue-text: #EF476F`, `--timeline-system-bg`, `--table-hover-bg`, `--input-ring`, `--modal-backdrop`, `--scrollbar-thumb`, `--chart-grid`, `--chart-axis`, `--chart-axis-muted`, `--chart-line`, `--chart-line-text`, `--stage-won`), plus `[data-theme="dark"]` overrides matching [spec.md](../../spec.md) (`--bg-page: #0B252E`, `--bg-card: #11323F`, `--bg-alt: #173E4E`, hover/system `#1C4859`, active filter `#1E4B5C`, Pipeline cards `#194454` on `#11323F`/`#143846` columns, `--bg-overdue: #381824`, `--ink: #E3ECEF`, `--ink-muted: #B4C8D0`, `--ink-subtle: #9BB5BF`, `--sea-text: #5CE8C1`, `--marigold-text: #FFD97D`, `--coral-text: #FFB096`, `--cerulean-text: #72D3F2`, `--alert-text: #FF9DB3`, `--overdue-text: #FF9DB3`, `--btn-danger-bg: #B9274E`, `--pill-alert-bg: #B9274E`, `--stage-won: #34E8B8`, and `color-scheme: dark`).
- [frontend/src/styles/global.css](../../../frontend/src/styles/global.css): Replace all remaining hardcoded hex/rgba values with semantic tokens from `tokens.css`, set `color-scheme` via token so native controls (`select`, date pickers, scrollbars) match the active mode, and style `.theme-toggle` cleanly inside `.topbar-actions`.
- `frontend/src/theme.ts` (new): Dependency-free theme module managing `"light" | "dark"` state, safe `localStorage` persistence, `document.documentElement.dataset.theme` updates, and a `useTheme()` React hook (via `useSyncExternalStore`) so pages and components stay in sync without requiring a Context wrapper in tests.
- [frontend/src/components/Layout.tsx](../../../frontend/src/components/Layout.tsx): Render the compact icon + label pill toggle button inside `.topbar-actions` beside `headerAction` on every page (`"Dark mode"` + `Moon` icon when light; `"Light mode"` + `Sun` icon when dark, using existing `lucide-react` icons).
- [frontend/src/utils.ts](../../../frontend/src/utils.ts): Replace hardcoded hex color strings in `STAGE_META[stage].color` with CSS token references (`var(--sea)`, `var(--marigold)`, `var(--coral)`, `var(--cerulean)`, `var(--stage-won)`, `var(--raspberry)`).
- [frontend/src/pages/DashboardPage.tsx](../../../frontend/src/pages/DashboardPage.tsx): Replace hardcoded hex values in `WonChartTooltip`, `CartesianGrid`, `XAxis`, `YAxis`, `Bar`, and `Line` dots with CSS tokens so charts and tooltips follow the active mode while rendering identically in light mode.
- [frontend/src/pages/DealsPage.tsx](../../../frontend/src/pages/DealsPage.tsx) & [frontend/src/pages/DealDetailPage.tsx](../../../frontend/src/pages/DealDetailPage.tsx): Switch overdue `close_date` text from `var(--raspberry)` to `var(--overdue-text)` so light mode stays `#EF476F` while dark mode uses `#FF8FA8` (`>= 4.5:1` contrast over nested `#072B38` table rows and `.meta-tile` backgrounds).
- `frontend/src/test/theme.test.tsx` (new) & [frontend/src/test/DashboardPage.test.tsx](../../../frontend/src/test/DashboardPage.test.tsx): Vitest unit coverage for theme state, `localStorage` persistence, `Layout` toggle behavior across states, and tokenized chart/stage rendering.
- `e2e/tests/dark-mode.spec.ts` (new): Playwright end-to-end test verifying default light mode, toggling to dark mode and back across routes, `localStorage` persistence after `page.reload()`, zero horizontal overflow and zero console/page/external errors, and capturing the four screenshots in `docs/changes/dark-mode/`.
- `docs/changes/dark-mode/*.png` (new): Saved screenshots (`dashboard-light.png`, `dashboard-dark.png`, `pipeline-light.png`, `pipeline-dark.png`).
- [docs/STATUS.md](../../STATUS.md) (and final reconciliation check of [docs/spec.md](../../spec.md) if any token details shift during implementation).

## Order of work

### Phase 1 — Design tokens & theme state
1. Replace all remaining hardcoded hex/rgba values in `frontend/src/styles/global.css`, `frontend/src/utils.ts`, `frontend/src/pages/DashboardPage.tsx`, `frontend/src/pages/DealsPage.tsx`, and `frontend/src/pages/DealDetailPage.tsx` with semantic `:root` tokens in `frontend/src/styles/tokens.css`, verifying every light-mode value resolves identically to today.
2. Add the `[data-theme="dark"]` token block in `frontend/src/styles/tokens.css` implementing `#0B252E` page canvas, `#11323F` cards/panels/modals, `#173E4E` nested surfaces, `#194454` uniform Pipeline cards, `#1E4B5C` active filter pills, `#E3ECEF` primary ink, `#381824` overdue tint, calmed `#B9274E` danger/alert fills, balanced status/stage soft pills (`--*-soft`), lightened accessible text tokens (`--sea-text: #5CE8C1`, `--marigold-text: #FFD97D`, `--coral-text: #FFB096`, `--cerulean-text: #72D3F2`, `--alert-text: #FF9DB3`, `--overdue-text: #FF9DB3`, `--stage-won: #34E8B8`), and `color-scheme: dark`.
3. Create `frontend/src/theme.ts` and add the synchronous `<head>` script in `frontend/index.html` to hydrate `data-theme="dark"` from `localStorage` before first paint.

### Phase 2 — Header toggle across every section
1. Wire `useTheme()` into `frontend/src/components/Layout.tsx` and render the compact pill button inside `.topbar-actions` beside `headerAction`, displaying `Moon` + `"Dark mode"` when light and `Sun` + `"Light mode"` when dark.
2. Add `.theme-toggle` styling in `frontend/src/styles/global.css` using tokens so `.topbar` stays single-line without wrapping or horizontal overflow at `1280px+`.

### Phase 3 — Visual inspection & screenshots
1. Run the app against seeded data and inspect Dashboard (funnel, KPIs, 12-month bar/line chart and tooltip, follow-ups, recent activity), Organizations/Contacts/Deals tables & filters, Detail timelines & system entries, Form/Confirm modals, error banners, and the 6-column Pipeline board (overdue cards, drag overlay) in both modes.
2. Save desktop screenshots (`dashboard-light.png`, `dashboard-dark.png`, `pipeline-light.png`, `pipeline-dark.png`) in `docs/changes/dark-mode/` and visually verify contrast, chart legibility, and borderless surface hierarchy.

### Phase 4 — Automated tests, docs & full check
1. Add Vitest unit tests in `frontend/src/test/theme.test.tsx` (and verify chart/utils assertions in `DashboardPage.test.tsx`).
2. Add `e2e/tests/dark-mode.spec.ts` covering default light mode, toggle across sections, reload persistence in both modes, and desktop layout/error checks.
3. Confirm `docs/spec.md` matches the final code, update `docs/STATUS.md`, run `npm run format` if needed, and run `npm run check`.

## Risks

- **Surface hierarchy & flattening**: Because panels and cards have no outlines (`brand/SKILL.md`), page (`#0B252E`), cards (`#11323F`), nested rows/tiles (`#173E4E`), uniform Pipeline deal cards (`#194454` across `#11323F`/`#143846` columns), active filter pills (`#1E4B5C`), and modal backdrop (`rgba(6, 20, 26, 0.72)`) must maintain clear tonal steps without pure black cutouts or borders.
- **Tab color harmony & contrast**: `.btn-dark`, table `Delete` buttons (`--btn-danger-bg: #B9274E`), `Overdue` badges, `DealsPage`/`DealDetailPage` overdue dates, status/stage pills, and links use mode-scoped tokens so tables, filter controls, and timelines stay calm and WCAG AA accessible (`>= 4.5:1`) across every tab.
- **Recharts SVG token support & custom tooltip**: Replacing hardcoded hexes on Recharts SVG props (`CartesianGrid`, `XAxis`, `YAxis`, `Bar`, `Line` dots) and `WonChartTooltip` with `var(--...)` tokens must render cleanly in both Chrome and Vitest jsdom.
- **Top bar crowding at `1280px`**: Adding `"Dark mode"` / `"Light mode"` beside longer right actions like `"Add organization"` inside `.topbar` (`1fr auto 1fr`) risks wrapping or overflow unless styled compactly with `white-space: nowrap`.
- **Light-mode color drift**: Extracting hardcoded colors into `:root` tokens risks accidental shade shifts; every `:root` token must preserve the exact existing hex/rgba value.
- **Flash of light mode on reload**: Reading `localStorage` only inside React `useEffect` would flash light mode before switching to dark; the synchronous `<head>` pre-paint script in `frontend/index.html` avoids this.

## Proof

- **Unit tests (`vitest run`)**:
  - `frontend/src/test/theme.test.tsx` (new): verifies light mode is default when `localStorage` is empty or throws, toggling alternates `"light"` and `"dark"`, `document.documentElement.dataset.theme` and `localStorage` update synchronously, saved `"dark"` restores on load, and `Layout` renders `"Dark mode"` in light mode and `"Light mode"` in dark mode across pages.
  - Existing unit suite (`api.test.ts`, `utils.test.ts`, `DataTable.test.tsx`, `FormModals.test.tsx`, `ActivityTimeline.test.tsx`, `DashboardPage.test.tsx`, `ListPages.test.tsx`, `DetailPages.test.tsx`, `DetailAndPipeline.test.tsx`): verifies light-mode defaults, tokenized chart/stage rendering, and `>= 80%` coverage with zero regressions.
- **End-to-end tests (`npx playwright test -c e2e/playwright.config.ts`)**:
  - `e2e/tests/dark-mode.spec.ts` (new): loads `/` in a clean browser context, verifies light mode is active by default and the header button reads `"Dark mode"`, clicks `"Dark mode"`, verifies `data-theme="dark"` with `#0B252E` page canvas, `#11323F` cards/modals, and `#E3ECEF` ink, navigates across `/organizations`, `/contacts`, `/deals`, and `/pipeline` verifying the toggle stays `"Light mode"`, runs `page.reload()` and confirms dark mode remains active with zero horizontal overflow and zero console/page/external-network errors, then toggles back to light mode and confirms reload persistence.
  - Existing Playwright suite (`offline-and-layout.spec.ts`, `startup-and-restart.spec.ts`, `organizations.spec.ts`, `contacts.spec.ts`, `deals-and-pipeline.spec.ts`, `activities-and-dashboard.spec.ts`): confirms `1280x800` and `1440x900` layout parity, zero external network or console errors, and all CRM flows continue passing.
- **Full verification & artifacts**:
  - `npm run check` exits `0` across formatting, linting, type checks, secret scanning, unit coverage, and E2E tests.
  - Four screenshots (`dashboard-light.png`, `dashboard-dark.png`, `pipeline-light.png`, `pipeline-dark.png`) saved in `docs/changes/dark-mode/`.
