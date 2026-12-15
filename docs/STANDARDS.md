# Standards

How code is written in this repo, by people and by coding agents alike. Every change follows these rules, and `docs/REVIEW.md` checks changes against them.

The file has three parts:
1. **Coding standards:** a pointer to the generic catalog in `docs/standards/coding_standards.md`, and to which of its rules apply here.
2. **Secure coding standards:** a pointer to the generic catalog in `docs/standards/secure_coding_standards.md`, and to which of its rules apply here.
3. **Working practices:** how each change is run: the stages, git, docs, and the look and wording.
4. **Decisions on the open choices:** what was decided about coverage and the security checks, and where each is carried out.

Exceptions to any rule are recorded in the applicability file of the rule's catalog: `docs/coding/coding_applicability.md` for CS-, PR-CS- and MS- rules, and `docs/security/security_applicability.md` for SEC- rules.

**How to read it**
- Each rule has an ID: CS- for coding and SEC- for secure coding (both in their catalogs), PR-CS- for Accountable's own coding rules, and MS- for working practices. Reviews, fixes and lessons can then point to a rule by its ID.
- "Checked by" says what enforces the rule: a check in `npm run check`, a test, or review. A rule a tool can check belongs in the checks, not only in review.
- **Draft:** this version is for the owner to review.

## 1. Coding standards

The coding rules are generic, the same for every project, and live in their own catalog. This file only says where they are and when to read them, the same way as section 2.

| File | What it holds |
|---|---|
| `docs/standards/coding_standards.md` | The catalog: general rules (naming, functions, comments, unused code, abstractions, errors), structure, tests, checks, and a section for each language (TypeScript, React, Python, others). Each rule has how it's checked and why. Versioned, with the steps for changing it at the bottom. |
| `docs/coding/coding_applicability.md` | Which of those rules apply to Accountable, the tools that meet them (Prettier, ESLint, ruff, ty, tsc, coverage), the evidence, the gaps, and Accountable's own rules (PR-CS-). |

**When to read the rules.**
- Read sections 1 to 4 of the catalog (general, structure, tests, checks) once, and again when the catalog's version goes up.
- Read the language section before working in that language.
- Read Accountable's own rules (PR-CS-) before changing the code structure.

A rule marked as applying in `coding_applicability.md` is as binding as any rule in this file.

**The checks.** `npm run check` runs every tool-enforced rule, and fails if any of them fails. Its tools are listed in `coding_applicability.md` section 2. Fix what the checks find, without weakening any rule. If a rule doesn't suit this project, ask the owner first and record it as an exception in `coding_applicability.md`. `npm run check` passes before any piece of work is called finished.

## 2. Secure coding standards

The secure coding rules are generic, the same for every project, and live in their own catalog. This file only says where they are and when to read them.

| File | What it holds |
|---|---|
| `docs/standards/secure_coding_standards.md` | The catalog: rules for every project, organized by the OWASP Top 10 lists (Web, API, LLM, Agentic, ML, Mobile, CI/CD, Non-Human Identities, Containers and others), each with how it's checked, its source and the OWASP risks it reduces. Versioned, with the steps for changing it at the bottom. |
| `docs/security/security_applicability.md` | Which of those lists and rules apply to Accountable, how each is met, the evidence, and the gaps. Checked again at the Design stage of every change. |
| `docs/changes/<branch name>/security.md` | One change's security check: what it touches, and the results at Deploy. |
| `docs/security/security_status.md` | What's done, the decisions and why, what's pending, and prompts for picking the work up again. |

**When to read the rules.** Before writing or changing code that touches any of these, read the rules that apply in the catalog's matching section:
- inputs or the API;
- sign-in or permissions;
- secrets or settings;
- dependencies;
- logging;
- AI features, or the coding agents' settings;
- CI or deployment.

A rule marked as applying in `security_applicability.md` is as binding as any rule in this file.

## 3. Working practices

How each change is run. These rules are about the process rather than the code, so they live here and not in a catalog. If the team adopts them across projects, they can move into a generic catalog of their own.

### 3.1 Change process

| ID | Rule | Checked by | Why |
|---|---|---|---|
| MS-01 | Every change has its own branch, named after it, and its own folder `docs/changes/<branch name>/`, with `intent.md`, `plan.md` and `security.md`. `main` only receives merges. | Review | Each change is reviewed and merged as a whole, and its reasons stay with it. |
| MS-11 | Every change goes through the six stages: Plan, Design, Build, Test, Deploy and Maintain. Each stage ends with its gate, and the owner's go-ahead, before the next one starts. Things noticed while using the app go to `docs/STATUS.md` under "Ideas for later", one line each. | Review | Skipping a stage moves its mistakes to a later, more expensive one. |
| MS-12 | Before a change merges, it's reviewed against `docs/REVIEW.md`, and every Important finding is fixed. | Review | A second reader finds what the author can't. |

### 3.2 Git

| ID | Rule | Checked by | Why |
|---|---|---|---|
| MS-02 | Commit messages start with the stage, such as `Plan: intent.md agreed` or `Build: dark mode`. Coding agents commit only when the person asks (SEC-AGT-13). | Review | The history shows where each change was in its stages. |
| MS-03 | Never skip the hooks (`--no-verify`) to get a commit through. Fix the cause. | CI repeats the checks | A skipped hook lets a known problem in. |
| MS-04 | Push only to a remote you own (here, your fork). Never push to `origin`, which is the course's repo. | Agent settings (`git push` asks first) | A push to someone else's repo can't be taken back. |

### 3.3 Docs

| ID | Rule | Checked by | Why |
|---|---|---|---|
| MS-05 | Update the docs in the same change as the code they describe:<ul><li>`docs/spec.md` for behaviour;</li><li>the applicability files when a rule's status changes;</li><li>`docs/STATUS.md` when a piece of work is done.</li></ul> | Review | Docs updated later are usually never updated. |
| MS-06 | Add lessons to `docs/lessons_learned.md` at the end of each stage, written so they apply to any project. | Review; `docs/IMPROVE.md` once it's added (harness practice 6) | The next change, and the next project, start ahead. |
| MS-09 | `README.md` stays short. | Review | Details belong in `docs/`, where they're kept up to date. |

### 3.4 Look and wording

| ID | Rule | Checked by | Why |
|---|---|---|---|
| MS-07 | The UI follows the brand skill (`.claude/skills/brand/SKILL.md`). No overuse of gradients, and no borders on one edge of a panel. | Review; a UI check once one is set up | One look across every screen. |
| MS-08 | Plain, down-to-earth wording in the app, the docs and messages. No "It's not X, it's Y" phrasing, and no emojis anywhere in code, output or logs. | Review | Clear for every reader, and the owner's preference. |

MS-10 (US formats for dates and money) was removed while this file was a draft. It repeated CS-TS-05 and spec 1.5, which already cover it.

## 4. Decisions on the open choices

The owner agreed all five on 2026-12-15. Each one is carried out in the step named.

| # | Choice | Decision | Why | Carried out in |
|---|---|---|---|---|
| 1 | Coverage target (CS-TST-04) | A floor that only rises, with 80% as the long-term goal:<ul><li>**backend:** 95% (97% when measured on 2026-12-15);</li><li>**frontend:** measured first. At 80% or more, the threshold is today's figure rounded down to the nearest 5. Below 80%, the threshold is today's figure, raised by tests for real logic (forms, money input, board figures), never for chart markup.</li></ul>Thresholds live in the test tools' config files. Files with no logic (such as `main.tsx`) are left out, each recorded as an exception in `docs/coding/coding_applicability.md`. | A flat 80% would let the backend fall 17 points unnoticed, and could push the frontend into brittle tests (CS-TST-02). A rising floor catches any slip from the first day. | Harness practice 3, add the checks |
| 2 | Security lint rules (SEC-WEB-18 to SEC-WEB-20) | Add now: ruff's `S` (bandit) rules for Python, and ESLint's `react/no-danger` and `no-eval`. `assert` stays allowed in tests. Other false alarms are recorded as exceptions in `docs/security/security_applicability.md`. | They cost almost nothing on top of ruff and ESLint, and turn three review-only rules into automatic checks. | Harness practice 3, add the checks |
| 3 | Dependency scans (SEC-WEB-12) | Not in `npm run check`. In CI on every push, and on a weekly schedule, failing on high and critical. Plus `npm run audit` to run by hand. | The scans need the internet and their results change daily. The local checks stay fast, offline and repeatable. CI still catches new vulnerabilities, including in code that hasn't changed. | `npm run audit` in practice 3; the CI jobs in practice 4 |
| 4 | Content Security Policy (SEC-WEB-08) | With the change that publishes the app (sign-in and deployment). Two simple API headers (`X-Content-Type-Options: nosniff`, and no framing by other sites) are optional before then. | The app runs only locally, with no third-party scripts, and Vite's dev server needs inline scripts that a strict policy would block. | The publishing change (GAP-01 stays parked) |
| 5 | SAST (static analysis) | Its own CI job, reporting only at first, then failing once the first findings are dealt with. CodeQL if the fork is public, otherwise Semgrep's free edition. | Low cost now, and in place before sign-in and several users make data-flow flaws likely. | Harness practice 4 |

## Change log

| Date | Change |
|---|---|
| 2026-12-15 | First version, from the owner's draft of the checks: three parts (coding, secure coding, misc), with IDs and how each rule is enforced. For the owner's review. |
| 2026-12-15 | Section 2 now points to the generic catalog `docs/standards/secure_coding_standards.md` and to `docs/security/security_applicability.md`, following the owner's review. |
| 2026-12-15 | Section 1 now points to the generic catalog `docs/standards/coding_standards.md` and to `docs/coding/coding_applicability.md`, following the owner's review. The owner's coding guidelines (naming, short functions, comments, deleting unused code, abstractions, brittle tests) are in the catalog. |
| 2026-12-15 | Section 3 renamed "Working practices" and grouped:<ul><li>MS-11 (six stages) and MS-12 (review before merge) added;</li><li>MS-02 aligned with SEC-AGT-13;</li><li>MS-06 and MS-07 point to checks that exist or are planned;</li><li>MS-10 removed as a repeat;</li><li>a Why column added.</li></ul>Section 4, Exceptions, moved to the applicability files. The open choices are now section 4. |
| 2026-12-15 | Section 4 records the owner's decisions on the five open choices: the coverage floor, security lint rules, dependency scans, the Content Security Policy and SAST. |
