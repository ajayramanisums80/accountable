# Improve the harness

Run this at Deploy, after the review fixes and before the push and the merge.

1. Look at what went wrong on this change: the review's findings, what the person corrected, what the hooks caught, and what CI or the security scans caught.
2. For a mistake that has happened twice, make it hard to repeat. If a tool can catch it, add it to the checks instead of writing a rule:
   - A check, at the earliest layer that catches it: `npm run check`, a hook in `scripts/hooks/`, or a workflow in `.github/workflows/`. A slow check, or one that needs the internet, goes in CI, not a hook. Give a new check tests, and record the rule it meets, with evidence, in `docs/coding/coding_applicability.md` or `docs/security/security_applicability.md`. Never loosen, switch off or ignore a rule without asking the person first.
   - A correction in `AGENTS.md` or `docs/REVIEW.md`, where no tool can catch it. Keep `AGENTS.md` short, and move detail into the file it points to.
   - A suggestion for `docs/STANDARDS.md`, for the person to make. Don't edit that file.
3. Add a line to the change log at the end of this file: the date, what changed in the harness and why, and this change's numbers — how long `npm run check` and `check:quick` took, how long CI ran, how many review findings there were, and how many failures the hooks or CI caught.
4. Remove anything out of date in the harness: `AGENTS.md`, the docs it points to, the checks, hooks and workflows. Every few changes, look over the whole harness — instructions, permissions, skills, MCP servers, checks, hooks and CI — and remove what no longer earns its place.
5. Improve this file, so that the next round makes a better change. Keep this as the last step.

## Change log

| Date | What changed in the harness | Why |
| --- | --- | --- |
| 2026-12-16 | The improvement step itself (practice 6): `docs/IMPROVE.md` runs at Deploy, and `AGENTS.md` points to it. First run, on the harness change. Its numbers: `npm run check` about 65s, `check:quick` about 16s, CI 3m28s, security scans 1m11s; CodeQL's 3 findings in our own code, all fixed; the 5 planted flaws each caught by at least one layer, 3 of them by the hooks. | No new rule this round: the harness change's repeated mistakes — unpinned versions, docs drift, the formatter's read-then-write race — are already caught by checks, or by this file. |
