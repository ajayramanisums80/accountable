# Coding standards

| Version | Date | Owner | Approved by |
|---|---|---|---|
| 1.0.0 | 2026-12-15 | [To be filled by the organization: owner role, usually the tech lead] | [To be filled by the organization: approver role] |

How code is written in any project, by people and coding agents alike. This catalog is the same for every project. Which rules apply to a project, which tools enforce them, and the project's own extra rules are in that project's coding applicability file (template in Appendix A). The secure coding rules are in their own catalog, `secure_coding_standards.md`, next to this one.

## How to use this catalog

1. **Starting a project:** copy the applicability template (Appendix A). Fill in the project profile (languages, frameworks, tools), then mark each rule Met, Gap, To check, Later or N/A. Name the tool or file that meets each one.
2. **While writing code:** follow every rule that applies. Read the general sections (1 to 4) once, and the language section before working in that language.
3. **When adding a language or framework:** check the matching section, and update the applicability file in the same change. If there's no section for it, raise a catalog change (see Maintaining this catalog).
4. **At review:** the reviewer checks the change against the rules that apply. Anything a tool could check is a candidate for the checks.
5. **When a rule can't be followed:** ask the owner. If they agree, record an exception in the applicability file, with the reason and a date to review it. Never just skip the rule.

There's no separate per-change file for coding standards. Each change's results are the output of the project's check command and CI, and the review's findings.

## Columns

- **ID:** `CS-<area>-<number>`, such as CS-GEN-03. IDs are never reused.
- **Rule:** what to do, written for any stack.
- **Checked by:** what enforces it:
  - FM, formatter;
  - LN, linter;
  - TC, type check;
  - CX, complexity limit;
  - CV, coverage target;
  - TS, test;
  - ST, structure test (a test that checks how the code is organized);
  - RV, review.
- **Why:** the reason, so the rule can be weighed when it doesn't fit.

## 1. General

| ID | Rule | Checked by | Why |
|---|---|---|---|
| CS-GEN-01 | Name things with care, so the code says what it does. Names say what something is or does, in the words of the domain. Avoid abbreviations, vague words such as `data`, `info` or `handle`, and names that need a comment to explain them. | RV | Code is read far more often than it's written. Good names make most comments unnecessary. |
| CS-GEN-02 | Keep functions and methods short, with one purpose each. If a function needs "and" to describe it, split it. | CX, RV | Short functions with one job are easier to name, test and change. |
| CS-GEN-03 | No function goes over a cyclomatic complexity of [Project: limit, default 15]. Split a function that does. Don't silence the limit with an ignore comment. | CX | A function with many paths is hard to read and to test fully. |
| CS-GEN-04 | Write code that's readable enough to need only short comments. Comments explain why: a reason, a constraint, a trap. They don't repeat what the code says. | RV | Comments that restate the code go stale and mislead. The reasons are what the code can't say. |
| CS-GEN-05 | Delete unused code. Never comment it out to keep it: version control keeps the history. This covers unused imports, variables, functions and files too. | LN, RV | Dead and commented-out code confuses readers and goes stale. |
| CS-GEN-06 | Keep abstractions clean, with a clear separation of concerns. Don't abstract before it's needed: wait until the same thing is needed in three places, or a design decision requires it. | RV | The wrong abstraction costs more than some repetition, and it's harder to undo. |
| CS-GEN-07 | Follow the patterns already in the code, unless the change deliberately replaces them everywhere. | RV | One way of doing each thing keeps the codebase learnable. |
| CS-GEN-08 | Name constants for numbers and strings that carry meaning. Settings that vary by environment come from configuration, read in one place. | LN, RV | Magic values hide intent, and settings scattered through the code get missed. |
| CS-GEN-09 | Handle errors where something useful can be done about them. Never swallow an error silently. Let unexpected errors reach the one place that reports them. | LN, TS, RV | Swallowed errors turn into wrong data and bugs that are hard to trace. |
| CS-GEN-10 | Fix problems at their root cause, proven with evidence (a failing test, a log, a reproduction) before the fix. | RV | Fixing symptoms leaves the cause to come back elsewhere. |
| CS-GEN-11 | Every behaviour the code has is described in the project's spec. If the code does something the spec doesn't say, update the spec in the same change, or remove the code. | RV | The spec is the authority. Undocumented behaviour can't be reviewed or kept on purpose. |
| CS-GEN-12 | Add a dependency only when the plan makes the case for it. Prefer the standard library and what the project already uses. | RV | Every dependency is code to update, secure and understand (see also SEC-WEB-11). |

## 2. Structure

| ID | Rule | Checked by | Why |
|---|---|---|---|
| CS-STR-01 | Follow the code structure the project's spec defines. By default, organize by feature, not by technical layer: each feature keeps its models, rules, routes and screens together. | ST, RV | A change then touches one place, and features can grow without tangling. |
| CS-STR-02 | Keep dependencies between features one-way and few. Shared code holds only what isn't about one feature. | ST, RV | Two-way dependencies make features impossible to change alone, and cause circular imports. |
| CS-STR-03 | Business rules live in one place, on the server, so every screen and entry point behaves the same. | TS, RV | Rules copied into several places drift apart. |
| CS-STR-04 | Read the current time through one function, so tests can fix "today". | TS, RV | Code that reads the clock directly can't be tested reliably. |
| CS-STR-05 | Database access goes through one layer, with no database-specific features unless the spec chooses the database for good. | TS, RV | Keeps a later move to another database to a change of connection. |
| CS-STR-06 | When a file passes [Project: size limit, default about 400 lines], split it, for example into a folder of the same name. Not before. | ST, RV | Very long files are hard to navigate, and splitting too early adds files with no benefit. |

## 3. Tests

| ID | Rule | Checked by | Why |
|---|---|---|---|
| CS-TST-01 | New behaviour comes with tests. A bug fix comes with a test that fails without the fix. Run it once without the fix to see it fail. | RV | Untested behaviour breaks silently. A test that never failed may not test anything. |
| CS-TST-02 | Test behaviour through public interfaces, not implementation details. A test fails only when behaviour changes, not when the code is reorganized. Avoid asserting on private functions, internal calls, exact markup or call order unless that's the behaviour. | RV | Brittle tests break on every refactor, slow changes down, and get loosened until they test nothing. |
| CS-TST-03 | Never skip, delete or loosen a test to make it pass. Fix the cause. A test left focused (`.only`) fails the run. | LN, RV | A test switched off is a check switched off. |
| CS-TST-04 | Unit test coverage is at least [Project: target]. The target only goes up. | CV | Coverage doesn't prove quality, but untested code is a known blind spot. |
| CS-TST-05 | Tests are deterministic and isolated: fixed time and random seeds, their own data, ports and database. They never touch a running copy of the app or real data. | TS | Flaky tests get ignored, and tests that share state fail in ways that are hard to trace. |
| CS-TST-06 | Tests sit next to the code they test, or in the project's agreed test folder. | ST, RV | Tests are found, run and updated with their code. |
| CS-TST-07 | End-to-end tests cover what users do, in a real browser or client, and fail on any console error. | TS | Unit tests can pass while the product is broken. |
| CS-TST-08 | Each test says what it proves, in its name. | RV | A failing test with a clear name points at the problem. |

## 4. Checks

| ID | Rule | Checked by | Why |
|---|---|---|---|
| CS-CHK-01 | One command runs every check (format, lint, complexity, types, secret scan, tests with coverage) and fails if any of them fails. It runs them all even when one fails, then prints a summary. | CI | One command, run the same way by everyone and by CI, leaves no excuse for skipping a check. One run shows every problem. |
| CS-CHK-02 | A quick version runs the same checks without the end-to-end tests, and a format command fixes the formatting. | RV | Fast feedback while working. The formatter fixes what it can, so nobody argues about style. |
| CS-CHK-03 | Fix what the checks find. Never weaken, switch off or ignore a rule to get past it. If a rule doesn't suit the project, ask the owner first, and record the decision as an exception in the project's coding applicability file. | RV | Checks only work if they can't be bargained with. |
| CS-CHK-04 | The full check passes before any piece of work is called finished. | RV, CI | "Done" means the same thing for everyone. |
| CS-CHK-05 | The hooks and CI run the same checks as the command. CI repeats everything, because hooks can be skipped. | CI | The machine and CI agree, and a skipped hook is still caught. |

## 5. TypeScript and JavaScript

| ID | Rule | Checked by | Why |
|---|---|---|---|
| CS-TS-01 | A formatter (such as Prettier) formats every file. | FM | Consistent style with no discussion. |
| CS-TS-02 | A linter (such as ESLint) passes with the recommended TypeScript rules. | LN | Catches common bugs early. |
| CS-TS-03 | TypeScript `strict` mode, with no type errors in the app or the tests. | TC | Types catch whole classes of bugs before they run. |
| CS-TS-04 | No `any`. Where a type can't be known, use `unknown` and narrow it. | LN, TC | `any` switches type checking off for everything it touches. |
| CS-TS-05 | Use the platform's built-in formatters (`Intl`) through shared helpers for dates, numbers and money. Money always shows its currency. | TS | Formatting stays consistent and correct across locales. |

## 6. React and other UI frameworks

| ID | Rule | Checked by | Why |
|---|---|---|---|
| CS-UI-01 | The linter's React Hooks rules pass. | LN | Misused hooks cause bugs that only show at run time. |
| CS-UI-02 | Colours, spacing and fonts come from design tokens, never hard-coded in components. | LN, RV | One place to change the look, and themes (such as dark mode) become possible. |
| CS-UI-03 | Every control can be reached and used with the keyboard, has a visible focus ring and a label, and text meets the contrast the project's design sets. The linter's accessibility rules (such as `jsx-a11y`) pass. | LN, TS, RV | Accessibility is a requirement, and much of it can be checked by tools. |
| CS-UI-04 | Components hold display logic only. Business rules stay on the server (CS-STR-03). | RV | Rules in components drift from the server's. |

## 7. Python

| ID | Rule | Checked by | Why |
|---|---|---|---|
| CS-PY-01 | A formatter (such as `ruff format`) formats every file, and a linter (such as `ruff check`) passes. | FM, LN | Consistent style, and common bugs caught early. |
| CS-PY-02 | Every function has type hints, and a type checker (such as ty or mypy) finds no errors. | TC | Types catch bugs before they run and document the code. |
| CS-PY-03 | Use one package manager with a lock file, for everything: adding packages and running code (such as `uv add` and `uv run`). | RV | Everyone gets the same versions, and nothing runs in the wrong environment. |
| CS-PY-04 | Request and response bodies are validated models (such as Pydantic) at every boundary. | TS | Bad data is caught at the edge with a clear message (see also SEC-WEB-17). |

## 8. Other languages

**Maturity:** starter. The first project in each language writes its section with the same rules: a formatter, a linter, a type checker where the language has one, a complexity limit, and coverage.

| Language | Formatter | Linter | Type check | Complexity |
|---|---|---|---|---|
| Go | gofmt | go vet, staticcheck | the compiler | gocyclo |
| Java, Kotlin | google-java-format, ktfmt | Checkstyle, detekt | the compiler | Checkstyle, detekt |
| C# | dotnet format | .NET analyzers | the compiler | .NET analyzers |
| Shell | shfmt | ShellCheck | (none) | (none) |

## Maintaining this catalog

The same steps as the secure coding catalog's "Maintaining this catalog" section:
- **Versions:** major when a rule is retired or its meaning changes, minor when one is added, patch for wording.
- **IDs:** never reused. A retired rule stays in its table, marked "Retired in [version]: [reason]".
- **What triggers a change:**
  - a mistake that happens twice (through `docs/IMPROVE.md`);
  - a review finding that a rule would have prevented;
  - a new language or framework in any project;
  - a rule that keeps needing exceptions.
- **How a change is made:** on a branch, reviewed by [To be filled by the organization: owner role], merged with a change log entry. Each project's applicability file records the catalog version it was checked against.
- **Regular review:** at least yearly. Remove what no longer earns its place.

## Change log

| Version | Date | Change | Reason | By |
|---|---|---|---|---|
| 1.0.0 | 2026-12-15 | First version, from `docs/STANDARDS.md` section 1 and the owner's coding guidelines (naming, short functions, comments, deleting unused code, abstractions, brittle tests) | Generic coding standards for every project, like the secure coding catalog | [Owner] |

## Appendix A: Template for a project's coding applicability file

~~~~markdown
# Coding applicability: [Project: name]

Which rules in the coding standards catalog apply to this project, which tools meet them, and the project's own rules.

| | |
|---|---|
| Catalog version checked against | [Version] |
| Last validated | [Date], on branch [branch] |
| Validated by | [Owner] |

## 1. Project profile
| Item | This project |
|---|---|
| Languages and frameworks | [Project] |
| Package managers | [Project] |
| Check command, quick check, format command | [Project] |
| Code structure defined in | [Project: spec section] |
| Complexity limit, file size limit, coverage target | [Project] |

## 2. Tools for each check
| Check | Tool, by language | Config file |
|---|---|---|

## 3. Rules
Status: Met (in place, with evidence), Gap (applies, not in place), To check (applies, not yet checked against the code), Later (applies when the trigger happens), N/A (with the reason).

| Rule | Status | How it's met in this project | Evidence | Trigger or gap |
|---|---|---|---|---|

## 4. Project rules
Rules only this project has, such as choices in its spec. ID: PR-CS-<number>.

| ID | Rule | Checked by | Why |
|---|---|---|---|

## 5. Gaps
| Gap | Rules | What's missing | Plan | Closed |
|---|---|---|---|---|

## 6. Exceptions
Rules deliberately not followed, with the owner's approval. An expired exception becomes a gap, or is renewed.
| Exception | Rule | Where (file or line) | Reason | Approved by | Review by |
|---|---|---|---|---|---|

## 7. Validation log
| Date | Change (branch) | Catalog version | What changed | By |
|---|---|---|---|---|
~~~~
