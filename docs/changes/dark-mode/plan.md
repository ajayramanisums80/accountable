# Plan: dark mode

## Files that change

- [frontend/index.html](../../../frontend/index.html): Inline synchronous script in `<head>` to read `localStorage` before first paint and set `data-theme="dark"` on `<html>` only when dark mode was previously saved, preventing any flash of light mode on reload while keeping light mode the default.
- [frontend/src/styles/tokens.css](../../../frontend/src/styles/tokens.css): Expand `:root` with semantic tokens covering the remaining hardcoded light-mode values (button fills/text, table/timeline subtle fills, scrollbars, chart gridlines/axes, modal backdrop, alert/cerulean text, stage colors) without changing any rendered light-mode color, and define `[data-theme="dark"]` tokens (`#04232E` page canvas, `#000000` panels and cards, `#CDD8DB` ink, subtle `#04232E`-derived tones for nested layers, lightened AA-compliant accent text/alert tokens, and `color-scheme: dark`).
- [frontend/src/styles/global.css](../../../frontend/src/styles/global.css): Replace all remaining hardcoded hex/rgba colors with tokens from `tokens.css`, set `color-scheme` via token so native controls match the mode, and style the compact theme toggle pill button in `.topbar-actions`.
- `frontend/src/theme.ts` (new): Small dependency-free theme module managing `"light" | "dark"` state, `localStorage` read/write (with storage-error fallback), DOM `data-theme` updates, and a React hook (`useTheme`) so components stay in sync without requiring a test wrapper around every page test.
- [frontend/src/components/Layout.tsx](../../../frontend/src/components/Layout.tsx): Render the theme toggle pill button on the right side of `.topbar-actions` beside `headerAction` across every page, showing a moon icon and `"Dark mode"` when light and a sun icon and `"Light mode"` when dark (via existing `lucide-react` icons).
- [frontend/src/utils.ts](../../../frontend/src/utils.ts): Replace hardcoded hex values in `STAGE_META[stage].color` with CSS token references (`var(--...)`) so stage bars, dots, and pipeline column headers adapt cleanly to dark mode.
- [frontend/src/pages/DashboardPage.tsx](../../../frontend/src/pages/DashboardPage.tsx): Replace hardcoded hex values in `WonChartTooltip`, `CartesianGrid`, `XAxis`, `YAxis`, `Bar`, and `Line` dots with CSS tokens so charts and tooltips follow the active mode.
- `frontend/src/test/theme.test.ts` (or component test alongside `Layout` tests) & [frontend/src/test/DashboardPage.test.tsx](../../../frontend/src/test/DashboardPage.test.tsx): Unit tests covering default light mode, toggling, `localStorage` persistence/hydration, accessible button labeling across pages, and tokenized chart/layout rendering.
- `e2e/tests/dark-mode.spec.ts` (new): End-to-end Playwright test verifying light-mode default, toggling across pages, `localStorage` persistence across `page.reload()`, zero horizontal overflow at desktop widths, zero console/page/external-network errors, and saving desktop screenshots of Dashboard and Pipeline in both modes to `docs/changes/dark-mode/`.
- [docs/spec.md](../../../docs/spec.md) & [docs/STATUS.md](../../../docs/STATUS.md): Update `docs/spec.md` to document dark mode, its token palette, and the header toggle, and record completion in `docs/STATUS.md`.
- `docs/changes/dark-mode/*.png` (new): Saved screenshots (`dashboard-light.png`, `dashboard-dark.png`, `pipeline-light.png`, `pipeline-dark.png`).

## Order of work

### Phase 1 — Tokenize all colors & add theme state
1. Audit every color in `frontend/src/styles/tokens.css`, `frontend/src/styles/global.css`, `frontend/src/utils.ts`, and `frontend/src/pages/DashboardPage.tsx` so light mode resolves to the exact same hex/rgba values it renders today.
2. Add missing semantic CSS variables to `:root` in `tokens.css` (secondary buttons, `.btn-dark` contrast tokens, `--cerulean-text`, `--alert-text`, `--timeline-system-bg`, `--table-hover-bg`, `--input-border`, `--modal-backdrop`, `--scrollbar-thumb`, chart grid/axis tokens, `--stage-won`) and replace the hardcoded values in `global.css`, `utils.ts`, and `DashboardPage.tsx`.
3. Define the `[data-theme="dark"]` block in `tokens.css` using `#04232E` page canvas, `#000000` cards/panels/modals, `#CDD8DB` primary ink, `#04232E`-derived dark teal tones for nested surfaces (`--bg-alt`, KPI tiles, pipeline cards, inputs, tracks, system timeline entries), dark rose tint for `--bg-overdue`, `color-scheme: dark`, and lightened text/accent variants verified to meet WCAG AA contrast against both `#000000` and `#04232E` surfaces.
4. Create `frontend/src/theme.ts` and wire the pre-paint `<head>` script in `frontend/index.html` so saved dark mode applies before React mounts and defaults to `"light"` when unset.

### Phase 2 — Header toggle across every section
1. Add the compact icon + label pill toggle button (`"Dark mode"` + moon icon when light; `"Light mode"` + sun icon when dark) inside `.topbar-actions` in `frontend/src/components/Layout.tsx` so it appears on every page (Dashboard, Organizations, Contacts, Deals, Pipeline, and all Detail pages) beside `headerAction` when present.
2. Add `.theme-toggle` styling in `frontend/src/styles/global.css` using tokens so it stays compact and never wraps `.topbar` or introduces horizontal overflow at `1280px`.

### Phase 3 — Visual verification across UI, charts, dialogs & messages
1. Start the dev server against seeded data and inspect light mode vs dark mode across Dashboard (funnel, KPIs, 12-month bar/line chart + tooltip, follow-ups, recent activity), list pages + search/status pills, detail views + system timeline entries, Form/Confirm dialogs, error/validation banners, and the 6-column Pipeline board (including overdue cards and drag preview).
2. Capture `dashboard-light.png`, `dashboard-dark.png`, `pipeline-light.png`, and `pipeline-dark.png` in `docs/changes/dark-mode/` and verify dark-mode text contrast and surface separation visually and by contrast ratio.

### Phase 4 — Tests, spec update & full verification
1. Add Vitest unit tests for `theme.ts` and `Layout` toggle behavior.
2. Add Playwright E2E coverage in `e2e/tests/dark-mode.spec.ts` proving light default, toggling, reload persistence, and error-free desktop rendering in both modes.
3. Update `docs/spec.md` and `docs/STATUS.md`, run `npm run format` if needed, and run `npm run check` to verify formatting, ESLint/ruff, type checks, gitleaks, unit coverage (`>=80%`), and all E2E tests pass.

## Risks

- **Nested `#000000` surface flattening**: Because cards/panels have no outlines, nested items inside black cards (Pipeline deal cards inside `#000000` stage columns, KPI tiles, modal cards over dark backgrounds, progress bar tracks, `.filter-pill.active`) could disappear unless `--bg-alt`, `--slate-soft`, and `--modal-backdrop` use distinct `#04232E`-derived dark teal tones and elevated modal/overlay shadows.
- **Inverted `.btn-dark` and dark text on dark backgrounds**: `.btn-dark` currently sets `background: var(--ink); color: #ffffff;`, while `.pill-cerulean`, `.form-error`, `.error-banner`, `--sea-text`, `--marigold-text`, `--coral-text`, and `Won` stage color (`#047857`) rely on light-surface colors. Each must move to theme-scoped tokens so lightened ink/text colors never collide with white button text or disappear on `#000000`.
- **Recharts SVG styling & tooltip surface**: `DashboardPage.tsx` hardcodes `#FFFFFF`, `#E6EDF0`, `#496A75`, `#6E8C96`, and `#118AB2` directly on Recharts SVG props (`CartesianGrid`, `XAxis`, `YAxis`, `Line` dot) and the custom tooltip. Switching these to CSS custom properties must render reliably in both Chrome and Vitest jsdom.
- **Header crowding at `1280px`**: Placing the toggle button inside `.topbar-actions` alongside longer labels like `"Add organization"` in a `1fr auto 1fr` grid could crowd at `1280px` if the pill padding or font size is too wide; `white-space: nowrap` and compact pill sizing keep the header single-line without overflow.
- **Light-mode drift**: Refactoring hardcoded values in `global.css`, `utils.ts`, and `DashboardPage.tsx` into tokens risks subtle color shifts in light mode; every `:root` token must preserve the exact existing light-mode color values.
- **Flash of light mode on reload**: Reading `localStorage` only inside React `useEffect` would briefly flash light mode before switching to dark; the synchronous `<head>` inline script in `frontend/index.html` prevents this.

## Proof

- **Unit tests (`vitest run`)**:
  - `frontend/src/test/theme.test.ts` (new): verifies light mode is the default when `localStorage` is empty or unavailable, toggling switches between `"light"` and `"dark"`, updates `document.documentElement.dataset.theme` and `localStorage`, restores saved `"dark"` on initialization, and renders `Layout` with `"Dark mode"` in light mode and `"Light mode"` in dark mode.
  - Existing suite (`api.test.ts`, `utils.test.ts`, `DataTable.test.tsx`, `FormModals.test.tsx`, `ActivityTimeline.test.tsx`, `DashboardPage.test.tsx`, `ListPages.test.tsx`, `DetailPages.test.tsx`, `DetailAndPipeline.test.tsx`): verifies no regressions across light-mode defaults, tokenized chart/stage rendering, and existing coverage (`>=80%`).
- **End-to-end tests (`npx playwright test -c e2e/playwright.config.ts`)**:
  - `e2e/tests/dark-mode.spec.ts` (new): opens `/` in a clean browser context, verifies light mode is active by default and the header button reads `"Dark mode"`, clicks `"Dark mode"`, checks `data-theme="dark"` and computed `#04232E` page / `#000000` card backgrounds and `#CDD8DB` ink, navigates across sections (`/organizations`, `/contacts`, `/deals`, `/pipeline`) confirming the toggle persists as `"Light mode"`, calls `page.reload()` and confirms dark mode remains active with zero horizontal overflow and zero console/page/external errors, then switches back to light mode and verifies reload persistence of `"light"`.
  - Existing Playwright specs (`offline-and-layout.spec.ts`, `startup-and-restart.spec.ts`, `organizations.spec.ts`, `contacts.spec.ts`, `deals-and-pipeline.spec.ts`, `activities-and-dashboard.spec.ts`): confirm existing layout parity (`1280x800` and `1440x900`), zero console/external errors, and all CRM flows still pass.
- **Full gate & visual artifacts**:
  - `npm run check` passes with zero errors or skipped checks.
  - Screenshots of Dashboard and Pipeline in both light and dark modes saved in `docs/changes/dark-mode/`.
