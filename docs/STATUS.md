# Status

## Done
- Moved brand guidelines into the `brand` project skill (`.agents/skills/brand/SKILL.md`), deleted `docs/BRAND.md`, and updated `AGENTS.md`.
- Finalized `docs/intent.md` with clarified MVP scope, stage defaults, deletion/unlink rules, activity roll-ups, read-only stage-change entries, required fields/case-insensitive uniqueness/validation rules, overdue and pipeline layout rules, prerequisites, offline font/currency constraints, and success criteria.
- Wrote `docs/spec.md` covering upfront engineering/design concerns, full MVP requirements, brand-aligned UI design, SQLAlchemy Core schema, FastAPI API endpoints, sample data, and testing/verification plan.
- Created four HTML design mockups of the Dashboard and Pipeline (`docs/mockups/`) with Playwright screenshots at 1280px desktop width; finalized and approved `docs/mockups/mockup-4-bento-symmetric.html` (with symmetric 50/50 cards, combined 12-month bar/line chart, and vertically scrollable Follow-ups and Recent Activity panels) alongside `docs/spec.md`.

## Next
- Application implementation (`backend/`, `frontend/`, `e2e/`, and root scripts in `package.json`) has not yet started.
