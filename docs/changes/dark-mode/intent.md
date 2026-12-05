# Intent: dark mode

## Problem

Accountable only has a light mode, and some people prefer a dark screen.

## Proposed outcome

A dark mode with a toggle on every page, across every section, placed on the right side of the top bar beside the primary action button as a compact icon + label pill button (`"Dark mode"` with a moon icon when light; `"Light mode"` with a sun icon when dark).

## Constraints

- Light mode stays the default, and the app remembers the choice in browser `localStorage` (applied immediately on reload without a flash).
- Light mode looks exactly as it does today, apart from the toggle.
- Colors stay in one place, as tokens, with no scattered overrides.
- Dark mode follows `.agents/skills/brand/SKILL.md` literally: `#04232E` page background, `#000000` panels and cards, and `#CDD8DB` ink, with subtle dark teal surface tones derived from `#04232E` for nested layers (pipeline cards, KPI tiles, input fills, and tracks) so cards remain borderless.
- Text in dark mode meets the same contrast rules as spec.md.
- Charts, dialogs and messages follow the mode too.
- Update `docs/spec.md` so it reflects dark mode, its tokens, and the header toggle.
- No new dependencies unless the plan makes the case for one.

## Not in this change

- Following the device's own dark mode setting.
- A layout for phones.

## Success criteria

1. npm run check passes.
2. A new end-to-end test proves that the toggle works and is remembered after a reload.
3. Screenshots of the dashboard and the pipeline in both modes are saved in docs/changes/dark-mode/.
