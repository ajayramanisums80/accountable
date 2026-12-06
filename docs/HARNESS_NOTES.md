# Harness Notes (Pending Updates)

Notes captured during `dark-mode` for follow-up later (do not forget to review when updating `AGENTS.md` or running Deploy harness improvements).

## Pending `AGENTS.md` Update: Require Reading `docs/STANDARDS.md` Before Coding

- **Observation**: In `AGENTS.md` under `## Where to find things`, `docs/spec.md` has an explicit directive (`**read this first**`), and `docs/IMPROVE.md` has an explicit trigger (`Follow docs/IMPROVE.md at Deploy...`), whereas `docs/STANDARDS.md` is only listed passively as `coding standards for all code in this repository`.
- **Impact**: During the `dark-mode` build stage, only part of `docs/STANDARDS.md` had been read earlier, and Sections 1–4 and 12.3–12.15 were only read in full when explicitly checked afterwards. Because the rule *"They are written as instructions to the agent"* appears inside `docs/STANDARDS.md` itself, a passive directory entry does not ensure the agent reads and applies the full file before writing code.
- **Proposed change to apply later to `AGENTS.md`**:
  - Update the `docs/STANDARDS.md` bullet under `## Where to find things` to:
    `docs/STANDARDS.md`: **read in full before writing code** — coding and security standards for all code in this repository
  - Or add an explicit workflow rule in `AGENTS.md`:
    Read `docs/STANDARDS.md` in full before writing or editing code, follow Sections 1–12, and call out any task-required deviations.

## Notes from `dark-mode` Standards Audit

- `frontend/index.html` uses a synchronous pre-paint inline `<script>` with `try { ... } catch {}` to prevent a light-mode flash when `localStorage` holds `"dark"`. Keeping an explanatory comment in `catch` (per `docs/STANDARDS.md` Section 7) and revisiting if a strict CSP (`Content-Security-Policy` without `'unsafe-inline'`, Section 12.12) is added later is worth noting during review/hardening.

## Pending `docs/spec.md` Gaps for Later (from `dark-mode` Review Nit 3)

- Update `docs/spec.md` §5.1 to reference `--chart-line` / `--chart-line-text` instead of `--cerulean` / `--cerulean-text` for the `Won revenue and deal count` line chart and tooltip.
- Clarify in `docs/spec.md` §6 (`Brand Fill Accents`) that `--cerulean` itself switches from `#118AB2` (light) to `#3BB8E3` (dark) in `tokens.css` (affecting `Negotiation` bars/dots and focus outlines, not only the dark chart line).
- Update `docs/spec.md` §5.4 (`Close date`) from `"Raspberry text"` to `--overdue-text` (`#EF476F` light / `#FF9DB3` dark).
