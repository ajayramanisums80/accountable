# Security status: secure coding standards and applicability

Read this first when coming back to the security standards work, after a lost session or after days, weeks or months. It says what was done, what was decided and why, what's pending, and which prompt to use next.

**Scope.** This file tracks:
- the generic secure coding catalog;
- Accountable's security applicability;
- the security checks for each change.

The reusable security process in `docs/security_process/` has its own status file, `docs/security_process/security_status.md`. That process is parked, and this work doesn't change it.

## Current state

| | |
|---|---|
| Last updated | 2026-12-15 |
| Branch | `harness` (harness engineering, practice 3: enforced standards) |
| Stage | The three files are written. **Parked for the owner's review:** on 2026-12-15 the owner said they'll review the security files later and send feedback. Meanwhile the work moved on to the rest of `docs/STANDARDS.md`. Nothing is committed. |
| Next step | When the owner is ready: their feedback on the security files, using prompt P2. |

## Files

| File | What it is | State |
|---|---|---|
| `docs/standards/secure_coding_standards.md` | The generic catalog, version 1.0.0. Rules for every project, organized by OWASP list, with how each is checked, its source and its risks. Maintenance steps at the bottom. Templates for the two files below in its appendices. | Draft, for review |
| `docs/security/security_applicability.md` | Accountable's profile, which lists and rules apply, how each is met, the evidence, and 9 gaps | Draft, for review |
| `docs/STANDARDS.md` | Section 2 now only points to the two files above, and says when to read the rules | Section 2 done. Section 1 now points to the coding catalog in the same way (D-15). Section 3 is still waiting for review. |
| `docs/changes/<branch>/security.md` | One per change, from Appendix B of the catalog | First one due with dark mode |
| `docs/security/security_status.md` | This file | Kept up to date |

## What's done

1. **2026-12-15:** `docs/STANDARDS.md` written in three parts: coding, secure coding and misc. It's built from the owner's first draft, which listed the checks for `npm run check`.
2. **2026-12-15:** owner feedback on section 2: organize the rules by OWASP list, and make them generic for every project. The project-specific part goes in a separate file. A sample was reviewed in `tmp/sample_security_standards.md`, which git ignores.
3. **2026-12-15:** the owner answered the four questions and asked four more. Agreed:
   - progressive disclosure;
   - a maintenance process with versions;
   - where results are kept;
   - what triggers the checks.
4. **2026-12-15:** the catalog, the applicability file and this status file written. `STANDARDS.md` section 2 cut down to a pointer.
5. **2026-12-15:** the owner will review the security files later. The work moved on to `STANDARDS.md` section 1, which now follows the same approach (D-15).

## Decisions and why

| ID | Decision | Why |
|---|---|---|
| D-01 | The secure coding rules are generic, the same for every project. Which ones apply to a project is in a separate file for that project. | The owner wants one process the whole team can use on any project. Applicability changes as a project grows, but the rules don't. |
| D-02 | The rules are organized by OWASP Top 10 list, with the columns ID, Rule, Checked by, From and OWASP Risk. Each list has an explanation and a risk table showing which rules cover each risk. | It shows which risks each rule reduces, and any risk with no rule. |
| D-03 | The lists covered: Web 2025, API 2023, LLM 2026, Agentic 2026, ML 2023 (draft), Mobile 2024, CI/CD 2022, Non-Human Identities 2025, Containers (Docker and Kubernetes), and other lists (Client-Side, Low-Code, Serverless). Proactive Controls and ASVS 5.0 are references. | These are OWASP's main risk lists. CI/CD and Non-Human Identities were added because the harness brings in hooks, CI and tokens. |
| D-04 | Write rules for every list, including lists no project uses yet (Mobile, ML, Containers). Each section has a maturity note, and "Starter" rules get reviewed by the first project that uses them. | The owner's choice: the process must be ready for any project and use case. |
| D-05 | Keep the full level of detail (34 rules in the Web list). | The owner's choice. |
| D-06 | Use the LLM Top 10 2026 edition and its IDs. | It was published in August 2026 and re-ranks the list. For example, Excessive Agency is now LLM03. The 2025 IDs would point at the wrong risks. |
| D-07 | For now, there's one generic catalog: `docs/standards/secure_coding_standards.md`. Its "From" column links each rule to the SCS- and AG- rules in the parked security process. When the process is unparked, the two merge into one, and the other points to it. | Two generic catalogs would drift apart. The security process can't change while it's parked. |
| D-08 | Progressive disclosure: `STANDARDS.md` points to the catalog and says when to read it, without copying the rules. | Agents and people read the short file every time, and the long one only when the work needs it, as with `AGENTS.md`. |
| D-09 | Where things live:<ul><li>the rules in `docs/standards/`;</li><li>the project's current state in `docs/security/security_applicability.md`;</li><li>each change's check and results in `docs/changes/<branch>/security.md`;</li><li>raw check output in the `npm run check` output and the CI logs, not committed.</li></ul> | This mirrors the repo as memory: `spec.md` is the current product, and change folders hold each change. Committing raw output on every run would only add noise. |
| D-10 | Validation is triggered:<ul><li>at Design, for every change;</li><li>while writing code, through the `AGENTS.md` pointer;</li><li>at the end of each agent turn (the Stop hook);</li><li>at commit (the pre-commit hook);</li><li>in `npm run check` and CI;</li><li>at the review's security pass;</li><li>at Deploy, through `IMPROVE.md`.</li></ul> | Each layer catches what the one before missed, and CI repeats everything because hooks can be skipped. |
| D-11 | Catalog versions are `major.minor.patch`. IDs are never reused, and retired rules stay marked. Each project's applicability file records the catalog version it was checked against. | Many projects depend on the catalog, and each needs to see when it's behind. |
| D-12 | Templates for the applicability file and the per-change `security.md` are in the catalog's appendices, not in Accountable's files. | Any project can start from them. |
| D-13 | The `AGENTS.md` changes are left to the owner, for later. | The owner's instruction. |
| D-14 | This status file sits in `docs/security/`, with the project's security files. | It tracks Accountable's security work. The parked process keeps its own status file. |
| D-15 | The coding standards follow the same approach: a generic catalog, `docs/standards/coding_standards.md`, and Accountable's `docs/coding/coding_applicability.md`, with `STANDARDS.md` section 1 as a pointer. Its progress is tracked in `docs/STATUS.md`, not here. | The owner asked for section 1 to match section 2. One pattern for both catalogs is easier for the team to learn. |
| D-16 | Exceptions are recorded in the applicability files, not in `STANDARDS.md`: SEC- rules in `security_applicability.md` (with a compensating control), and CS-, PR-CS- and MS- rules in `coding_applicability.md`. Both catalogs' templates have an Exceptions section. | An exception is about one project's use of a rule, the same as its status and gaps, so it belongs with them. |
| D-17 | The owner's decisions on the five open choices, recorded in `docs/STANDARDS.md` section 4:<ul><li>coverage floors that only rise;</li><li>security lint rules in practice 3;</li><li>dependency scans in CI, on every push and weekly, plus `npm run audit`;</li><li>a Content Security Policy with the publishing change;</li><li>SAST in CI in practice 4, reporting before failing.</li></ul>GAP-10 added for SAST. | See the Why column in `STANDARDS.md` section 4. |
| D-18 | `AGENTS.md`: the practice 3 prompt switches `npm test` to `npm run check` there. The owner's other `AGENTS.md` changes (GAP-07, the standards pointers) stay with the owner. The `harness` branch is exempt from MS-01, as exception CEXC-01. | The owner's decision on 2026-12-15. |

## Pending

**Owner review**
- [ ] Review `docs/standards/secure_coding_standards.md`.
- [ ] Review `docs/security/security_applicability.md`, including the gaps and the ASVS level 1 choice.
- [x] Open choices decided on 2026-12-15 (D-17).

**Wiring (after the review)**
- [ ] `AGENTS.md`: point to `STANDARDS.md` and the catalog, list when to read the rules, and say a change's Design stage checks applicability. The owner makes these changes.
- [ ] `docs/REVIEW.md`: check changes against `STANDARDS.md`, and in the security pass, against the rules that apply, and check that `security.md` is filled in.
- [ ] `docs/IMPROVE.md` (practice 6): at Deploy, confirm the evidence and gaps in the applicability file.
- [ ] A consistency script in `npm run check`:
  - every rule ID in the catalog has a row, or a range, in the applicability file;
  - every evidence file a "Met" row names exists;
  - the applicability file's catalog version matches the catalog.

**Checking the OWASP editions**
- [ ] LLM Top 10 2026: check the IDs and names against OWASP's own document. They were taken from a vendor's summary.
- [ ] Agentic Top 10 2026: check the names of ASI05 to ASI09. ASI01 to ASI04 and ASI10 were confirmed.
- [ ] Check the Mobile 2024, CI/CD 2022, Docker, Client-Side and Low-Code/No-Code editions, which weren't checked online.

**Accountable's gaps** (from `security_applicability.md` section 4). Parked by the owner on 2026-12-15. Review them before `harness` merges into `main`.
- [ ] GAP-01: Content Security Policy.
- [ ] GAP-02: dependency scans and security lint rules (practice 3).
- [ ] GAP-03: pin the MCP server and the CI actions.
- [ ] GAP-04: hooks and CI (practice 4).
- [ ] GAP-05: threat model (when the security process is applied).
- [ ] GAP-06: text length limits.
- [ ] GAP-07: coding agent rules in `AGENTS.md`.
- [ ] GAP-08: the owner's user-level agent token.
- [ ] GAP-09: a wider agent deny list.
- [ ] GAP-10: SAST in CI (practice 4).

**Later**
- [ ] Merge the catalog with `docs/security_process/secure_coding_standards.md` when the process is unparked (D-07). Give a source rule to each rule marked "New".
- [ ] The first `docs/changes/dark-mode/security.md`, at dark mode's Design stage.
- [ ] Finish `docs/lessons_learned.md` section 2.10 after the review (ten lessons written so far).

## Prompts

Use these after a lost session, or when coming back to the work. Each one starts by reading this file, so no context is needed.

**P1. Pick the work up again**
```
Read docs/security/security_status.md, then the files it lists under Files. Tell me in a few lines where the secure coding standards work stands, what was decided, and what's next. Don't change anything yet.
```

**P2. Give feedback on a file**
```
Read docs/security/security_status.md first. Here is my feedback on [file], section [section]:
[feedback]
Apply it, keeping the IDs, the "From" links and the OWASP risk mappings consistent across the catalog, the applicability file and STANDARDS.md. Don't change docs/security_process/ or AGENTS.md. Then update security_status.md: what's done, any new decisions with the reason, and what's pending.
```

**P3. Security check at a change's Design stage**
```
Read docs/security/security_status.md, docs/security/security_applicability.md and docs/changes/<branch>/intent.md. Check whether this change alters the project profile. Create docs/changes/<branch>/security.md from Appendix B of docs/standards/secure_coding_standards.md, listing the rules this change touches. If the profile changes, update the applicability file and add a line to its validation log. Then update security_status.md.
```

**P4. Security results at a change's Deploy stage**
```
Read docs/changes/<branch>/security.md. Fill in section 3 with the results of npm run check, the CI run, the review's security pass and the scans. Open or close gaps in docs/security/security_applicability.md, and update its evidence where it changed. Then update security_status.md.
```

**P5. Update the catalog**
```
Read docs/security/security_status.md and the "Maintaining this catalog" section of docs/standards/secure_coding_standards.md. [OWASP has published a new edition of X / a finding showed Y]. Propose the catalog changes with the new version number, wait for my approval, then apply them, add a change log entry, and list which applicability rows each project needs to check again.
```

**P6. Start a new project with the catalog**
```
Read docs/standards/secure_coding_standards.md. Create docs/security/security_applicability.md for this project from Appendix A: fill in the profile from the code and docs, then mark every list and rule Met, Gap, Later or N/A with evidence. List the gaps. Don't change any code.
```

## Change log

| Date | Change |
|---|---|
| 2026-12-15 | First version: files, decisions D-01 to D-14, pending work, and prompts P1 to P6. |
| 2026-12-15 | Parked for the owner's review. D-15 added: the coding standards follow the same approach. |
| 2026-12-15 | D-16 added: exceptions moved from `STANDARDS.md` to the applicability files. |
