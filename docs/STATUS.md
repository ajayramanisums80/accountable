The MVP is built: all nine phases of `docs/changes/mvp/plan.md` are done and `npm test` passes. The dashboard and pipeline have been compared with the chosen mockup and brought in line with it. Two code reviews found five issues each, and all are fixed (see the end of Build progress, and `docs/security_fix.md`). Next is the rest of the course's Test stage: the check in other browsers, the walkthrough by eye, and the owner's sign-off.

## How to run it

### What you need first

- **Node.js 24 or later**, from https://nodejs.org (the LTS download is fine).
- **uv**, the Python package manager, from https://docs.astral.sh/uv/getting-started/installation/. uv installs Python 3.12 for you.
- **Google Chrome**, from https://www.google.com/chrome/. The app also works in current Edge, Firefox and Safari.
- **gitleaks**, for `npm run check` and for committing (the pre-commit hook scans for secrets): on a Mac `brew install gitleaks`, otherwise from https://github.com/gitleaks/gitleaks/releases.
- **For CI, a fork you own.** CI runs on GitHub, on the fork, never on the course's repo (`origin`). The steps, from making the fork to reading the results, are in `docs/git_fork_steps.md`. Never push to `origin`.

### Open a terminal in the project folder

- **Mac:** in Finder, right-click the `accountable` folder and choose "New Terminal at Folder". If that isn't there, open Terminal, type `cd ` with a space, drag the folder into the window, and press Return.
- **Windows:** open the `accountable` folder in File Explorer, click the address bar, type `cmd` and press Enter.
- **Linux:** right-click inside the folder in your file manager and choose "Open in Terminal".

### Start it

```
npm run dev
```

The first start installs everything and takes a few minutes; it needs the internet. Later starts take a few seconds and work offline. It creates the database with sample data if there isn't one, then opens the dashboard in your browser at http://localhost:5173. Press Ctrl+C in the terminal to stop it.

If it says a port is in use, another program (or another copy of Accountable) is using it. Close that and try again.

### Other commands

- `npm run seed` puts the sample data back, replacing everything. It works while the app is running; switch back to the browser tab to see it.
- `npm test` runs every test: a TypeScript type check, the start scripts, the backend, the frontend, and end-to-end tests in Chrome. It runs all five even when one fails, ends with a summary, and exits with 1 if any test failed. The backend and frontend tests also fail if their coverage drops under its floor. The tests use their own ports and database, so they never touch your data, and they can run while the app is running.
- `npm run check` runs every check on the code, then every test: formatting, lint with the complexity limit and the security rules, the Python type check, and a secret scan. It takes about a minute. `npm run check:quick` leaves out the end-to-end tests and takes about 15 seconds. `npm run format` fixes the formatting.
- `npm run audit` checks the npm and Python packages for known vulnerabilities. It needs the internet.
- Committing runs a pre-commit hook, set up by the first install: it formats the staged files, then checks lint, types and secrets, in about 4 seconds. If it refuses the commit, it says why; fix that and commit again.
- Pushing to the fork runs CI on GitHub (`.github/workflows/ci.yml`): a secret scan first, then `npm run check`. Watch it in the fork's Actions tab. If it fails, it keeps the Playwright report for 7 days. A second workflow, "Security scans" (`security.yml`), runs `npm run audit` and CodeQL; CodeQL's findings are in the fork's Security tab, filtered by branch.

Your data is in `data/accountable.db`.

## What was built

- **Dashboard:** open pipeline, expected revenue, revenue won this month and last month, overdue follow-ups, revenue won by month over 12 months, the open pipeline by stage, the cumulative sales funnel, won and lost by month with the win rate, follow-ups to mark done, and recent activity.
- **Organizations, Contacts and Deals:** tables with search, sorting, filters and last activity; add, edit and delete with clear messages; record pages with linked records, figures and a timeline where you log notes, calls and emails with follow-ups.
- **Pipeline:** a board with a column per stage. Drag cards, or move them with the keyboard. Stage rules set probability and close dates, make contacts customers when a deal is won, and log each move.
- **Rules everywhere:** duplicate emails refused, contacts moving organization warned about, deleted records leaving linked ones flagged rather than lost.

## History

- `docs/intent.md` agreed: interview answers added on delete behaviour, stage probabilities, Won/Lost columns and close dates, activity links, required fields, dashboard chart range and sample data size.
- Second interview round: prerequisites and setup, contact becomes customer on a won deal, deal contact must work at the deal's organization, dashboard follow-ups (7 days, mark done in place), cumulative funnel, organization page totals and timeline, deals filter, US formats and Chrome as the target browser.
- Third and final round: same stage rules in the edit form as on the board, contacts changing organization, read-only automatic timeline entries, sample dates relative to the seed day, unique contact emails, whole-dollar values, and sign-off by the agent's walkthrough then the owner's.
- Added success criterion 9, which checks the problem itself is solved, and a last activity column on the Contacts and Organizations tables to support it.
- `docs/spec.md` written: requirements, design and brand tokens for the MVP, with eight concerns at the top. The owner accepted all eight recommendations.
- Second review of `docs/spec.md` against the intent, with these additions:
  - logging activities from an organization's page, with an About field;
  - an open pipeline by stage bar on the dashboard;
  - adding a deal logs no move;
  - forms fill in probability and close date when a stage is picked;
  - end-to-end tests on their own ports;
  - installs only when lockfiles change, so later starts work offline;
  - Edge, Firefox and Safari supported;
  - sample data that follows every rule;
  - no SQLite-only features;
  - empty and error states;
  - Won shown in Midnight in every chart.
- Three mockups of the dashboard and pipeline in `docs/mockups/`, each with a screenshot of both screens taken in Chrome with Playwright, ready for the owner to choose:
  - 1 Clear desk;
  - 2 Midnight hero;
  - 3 Today first.
- The owner chose mockup 2, Midnight hero, because its dashboard and pipeline look much richer. `docs/spec.md` records the choice in 2.6, and its screens and visual design sections now follow it. The changes cover:
  - an icon rail sidebar;
  - a Midnight panel with the figures and the revenue chart;
  - a full-width open pipeline band;
  - a win rate under the won and lost bars;
  - stage-coloured column headers;
  - cards with a probability bar.
- `docs/plan.md` written: the files to create, nine phases of work, risks, and the unit and end-to-end tests that prove it. No code yet.
- Checked `docs/plan.md` against every requirement in the spec, and closed the gaps found:
  - added tests for the start scripts and the database;
  - added navigation tests and five more frontend component tests;
  - added the missing checks to the end-to-end tests;
  - added a requirement coverage map to Proof, linking each spec requirement to where it's built and its tests.
- Validated `docs/plan.md` again before coding, and fixed:
  - the test-runner command, which Node 26 refuses;
  - the first-start order in `dev.mjs`;
  - expected errors that would have failed the end-to-end tests;
  - pytest's import path;
  - a database lock timeout;
  - the Vitest setup;
  - the API fields for typed values;
  - rule 6 in the deal form;
  - progress notes after each phase.
  
  Also added tests for organization figures, opening records by click, and deleting from a record page.
- Code structure changed to one place per feature, recorded in `docs/spec.md` 2.4 (now "Code structure") and throughout `docs/plan.md`:
  - backend: one module each for organizations, contacts, deals, activities and the dashboard, with every table in `db.py`;
  - frontend: one folder per feature under `features/`, with only generic UI in `components/`;
  - no extra layers.

  Behaviour, phases, risks and tests are unchanged apart from the file names. Two small additions: a feature-tangling risk, and tests that check the structure rules.
- `docs/lessons_learned.md` written for sharing with the team. It holds the lessons from planning this MVP, in a form that applies to any project:
  - the stage-by-stage workflow and its gates;
  - the lessons for each stage;
  - technical gotchas for this kind of stack;
  - a copyable MVP checklist;
  - review questions.

## Build progress

- Phase 1, the skeleton: the root `package.json` with `npm run dev`, `npm test` and `npm run seed`; `pyproject.toml` with the Python packages; the install-if-needed and start scripts with their tests; the FastAPI app with `/api/health` and the error format; the Vite React app with the fonts, colour tokens, icon rail, an empty page for each section and the server-down message; Playwright with its own ports and database, and a first test that the app opens on the dashboard.
- Phase 2, database and rules: every table in `backend/db.py`, and the rules for activities, organizations, contacts, deals (all six stage rules, positions and the board) and the dashboard figures, with pytest tests for each.
- Phase 3, sample data: `backend/sample_data.py` and `backend/seed.py` build 15 organizations, 40 contacts, 40 deals and about 100 logged activities, with dates relative to today. Each deal's history is replayed through the stage rules, which adds about 100 stage and customer entries on top. A new database is seeded on start, and `npm run seed` resets it, also while the app is running. Tests check every rule in spec 1.6.
- Phase 4, the API: every route in spec 2.3 is mounted from its feature module, with one error format (422 with a message per field; 403, 404 and 409 with a message and details). The reset route exists only in test mode. API tests through `TestClient` cover status codes, error bodies and the shape of each response.
- Phase 5, frontend foundation: `lib/` (API calls with the error format and the server-down state, date and money formats, money input, sorting with empty values last, stages from `shared/stages.json` with their colours) and the shared components (data table with search and sort kept in the URL, dialog, delete confirmation, badges, toasts, empty state, form field), with Vitest tests.
- Phase 6, Organizations, Contacts, Deals and Activities: the three tables with search, sort, filters and last activity kept in the URL; add, edit and delete with forms, field messages, delete dialogs with counts and saved messages; the three record pages with linked records, the organization's figures and add buttons, and timelines with logging (About on an organization's page), editing, deleting and follow-ups; the contact-move warning, the deal form's contact filter, stage prefill and rule 6, the duplicate email message and flag badges. Vitest tests for the forms and the timeline, and end-to-end tests for navigation, organizations, contacts, deals, activities and persistence (including a backend restart).
- Phase 7, Pipeline: the board with stage-coloured column headers, cards with the probability bar, late and flag badges, the summary strip, and Won and Lost showing a few cards with "N more". Cards move by drag (between and within columns, kept exactly where dropped) and by keyboard; the figures update straight away, the move is saved, and a failed save puts the card back with a message. "Add deal" in a column starts at that stage. Reopening a won deal whose contact moved clears the contact and says so. Vitest tests for the board figures and end-to-end tests for every case.
- Phase 8, Dashboard: laid out as the chosen mockup. The Midnight panel with open pipeline, expected revenue, won this month (and last month) and overdue follow-ups, and the 12-month revenue line chart; the open pipeline band; the cumulative funnel; won and lost bars with the win rate; follow-ups with mark done; and recent activity in two columns. Figures and panels link through to the board, the filtered Deals table and each record. End-to-end tests check every figure against the API, the links, follow-ups and the five questions within two clicks.
- Phase 9, finish: empty states on every table, timeline, list and chart; the server-down message checked with the server really stopped; this "How to run it" section; `npm test` passing in full (15 script tests, 163 backend, 83 frontend, 64 end-to-end); `npm run build --workspace frontend` passing its type check; and `npm run dev` checked from a fresh copy (first install and seed, no reinstall on the second start, the busy-port message for both ports, and Ctrl+C stopping both servers).
- Changes from the plan, recorded in `docs/plan.md` and spec 2.4:
  - `backend/validation.py` for shared field rules and errors;
  - `dealStage.ts` and `boardFigures.ts` renamed so no two files differ only by capital letters;
  - `Field`, `LoadError` and `ActivityPanel` components;
  - `httpx2` for the test client;
  - Vite started with `--bypass-lock`, so the tests can run while the app does.
- `docs/lessons_learned.md` has a new Build section and new technical gotchas from this stage.
- After the build, `npm test` was changed to run through `scripts/test-all.mjs`, with tests of its own. It runs every suite even when one fails, prints a summary, and exits with 1 if any failed. Before, `&&` stopped at the first failure. Playwright and Vitest now refuse a test left with `.only`. To prove the failure path, a failing test was added to the backend and the frontend for one run. Both were reported, the later suites still ran, and the exit code was 1. `AGENTS.md` has a Testing section saying to run it before calling work finished.
- `npm test` now starts with a TypeScript type check (`npm run test:types`, `tsc -b frontend tsconfig.json`), because Vitest and Playwright run TypeScript without checking its types. Before, only the frontend build checked them, and nothing checked the end-to-end tests. A new root `tsconfig.json` covers `e2e/` and `playwright.config.ts`, and `typescript` and `@types/node` are now root dev dependencies. A deliberate type error in an end-to-end file failed the run with exit code 1, and the other suites still ran. The clean run passes: type check, 21 script tests, 163 backend, 83 frontend, 64 end-to-end.
- Compared with the chosen mockup (2, Midnight hero): the mockup's HTML and the app were each shot at 1600 pixels wide with Playwright, using a fresh copy of the sample data. Changes made to match it:
  - the revenue chart is taller, with ring markers on each month (the latest a little larger), a fading fill, axis steps of $25k up to a round number, room under the line for the month names, and the title "Jan to Dec 2026" when both ends share a year;
  - the won and lost chart is taller;
  - the funnel's "% of the stage before" is now the share of value, not of deal count, to match the mockup and the panel's "Value reaching each stage" (spec 1.4 and 2.5 now say so);
  - the rail uses the mockup's Dashboard, Orgs and Pipeline icons. Lucide's Kanban icon is now three bare lines, so Pipeline has its own drawing;
  - the sample data now puts the biggest deals at the top of each open column, and its follow-ups are dated so the dashboard shows 3 overdue and 4 in the next 7 days, as in the mockup. Its figures now match the mockup's, apart from small differences in the funnel.
  - Left as they are: the mockup's search boxes (left out on purpose, spec 2.6), recent activity showing 10 entries (spec 1.4) where the mockup shows 8, and Lost showing 4 cards to the mockup's 3, the same as Won.
  - `npm test` passes: type check, 21 script tests, 164 backend, 85 frontend, 64 end-to-end. The new type check caught a type error in the new chart code on its first run.
- Not done by the build, left for the course's Test stage:
  - the check in Edge, Firefox and Safari;
  - the walkthrough and sign-off.
- Code review against `docs/REVIEW.md` (the Build and Test commits, three passes: bugs, security, spec and plan). Findings:
  1. **Important.** A deal moved from Won to Lost still counted as won in the funnel: it counted up to the stage it was lost from, and that stage was Won. The funnel's Won count then disagreed with the won and lost chart on the same page (13 against 12). **Fixed:** a deal lost from Won now counts up to Negotiation (`backend/dashboard.py`; spec 1.4 and 2.2 say so), with a test that failed before the fix.
  2. Any unexpected server error showed "Accountable's server isn't running", because FastAPI's crash page is plain text and the frontend reads any non-JSON 5xx as the server being down. Through the API, a deal value over about 9.2 quintillion caused such a crash, since the value had no upper limit. **Fixed:** unexpected errors now answer 500 in the JSON error format with a plain message, so the page shows it, and the details go to the server log. Deal values are limited to $1,000,000,000,000 in the backend and the form.
  3. Editing an activity through the API without a time reset its time to now, and without `done` cleared it. The app's own form always sends both. **Fixed:** an edit keeps the saved time, follow-up date and done when the request leaves them out.
  4. **Security.** The backend didn't check the Host header, so a DNS-rebinding page could read the data through it. There's no CORS setup, and nothing said how to allow a real domain name. **Fixed:** the backend answers only to `localhost`, `127.0.0.1` and the names in `ACCOUNTABLE_ALLOWED_HOSTS`, which Vite reads too. Changes sent from another website's page get 403. CORS is off unless `ACCOUNTABLE_CORS_ORIGINS` lists origins. `docs/security_fix.md` gives the details, the mitigations and the steps for publishing under a real domain name. Publishing still needs sign-in in front, since the MVP has none.
  5. Docs out of date: spec 2.7 said `npm test` runs three kinds of test, and the plan said four groups chained with `&&`. It now runs five suites through `scripts/test-all.mjs`. **Fixed** in spec 2.7 and plan sections 1 and 4. Spec 2.1 and 2.3 also now list the new settings and error answers.
  - `npm test` passes after the fixes: type check, 21 script tests, 175 backend, 87 frontend, 64 end-to-end. The end-to-end tests save through Vite's proxy with an Origin header, so they also show the new checks don't block the app's own page. Vite's host check was tried by hand: `crm.example.com` was refused until `ACCOUNTABLE_ALLOWED_HOSTS` named it.
  - `docs/lessons_learned.md` has a new section, 2.8 Code review and security, plus security items in the checklist, two review questions and four technical gotchas.
- Second code review against `docs/REVIEW.md`, of the fixes above (not yet committed). Nothing blocking. Findings:
  1. An activity edit that sent the time as empty (`null`) moved the activity to now. Leaving the time out kept it, but sending it empty didn't. Only reachable through the API. **Fixed:** an empty time now keeps the saved one too; a new activity still starts as now. The new test failed before the fix.
  2. A deal value of 17 digits or more got "Enter a whole number of dollars" in the form, not "Enter a value up to $1,000,000,000,000", because such numbers can't be held exactly and the reader gave up on them. **Fixed:** the form tells "not a number" apart from "too large" (`isMoneyText` in `lib/money.ts`), with tests for 13 and 17 digits.
  3. **Security.** A wildcard such as `*.example.com` in `ACCOUNTABLE_ALLOWED_HOSTS` passed the host check but failed the origin check, so the app's own page couldn't save. A bare `*` would switch the host check off. Vite writes wildcards differently again. **Fixed:** both servers check the setting at start with the same rules, refusing a bare `*` and anything with a scheme, port or path, and allowing `*.example.com` for subdomains (Vite gets `.example.com`). `ACCOUNTABLE_CORS_ORIGINS` is checked too. Tried by hand with Vite: a wildcard let `sales.example.com` in and kept `attacker.example` out, and `*` stopped it starting.
  4. **Security.** The origin check compared only the host name, so a page on any other `localhost` port, or an `http://` page on the published domain, counted as the app's own page. Also, with CORS switched on, an unexpected error's 500 answer had no CORS headers, so a page on another domain saw a CORS error and not the message. **Fixed:** a change is let in only when its `Origin` is exactly the request's own scheme, host and port, or a listed CORS origin. Route errors are answered inside the CORS layer and logged once. Checked against a real uvicorn behind a simulated proxy: the HTTPS page saved (201), and a missing `X-Forwarded-Proto` or a plain-HTTP page was refused (403). `docs/security_fix.md` now covers both reviews, and the steps for publishing under a real domain name include the proxy headers this needs.
  5. Docs and structure: the plan and spec didn't mention the new checks in `main.py` or list the new tests, the requirement coverage had no row for the host and origin settings, and `backend/deals.py` had grown to 407 lines, past spec 2.4's limit of about 400, at which a feature file becomes a folder. **Fixed:** `backend/deals/` is now a folder (`fields.py`, `rules.py`, `records.py`, `routes.py`), and `__init__.py` re-exports the names other modules use. The plan's file list, Proof and requirement coverage, and spec 2.4, describe the checks, the new tests and the folder. Spec 1.2 gives the value limit.
  - `npm test` passes after these fixes: type check, 21 script tests, 189 backend, 97 frontend, 64 end-to-end.
  - `docs/lessons_learned.md` 2.8 has six more lessons (reviewing the fixes, full-origin checks, checking settings at start, one set of rules for one setting, errors inside CORS, structure rules during fixes), plus three gotchas, two checklist items and a review question.
- Worth knowing: the palette validator flags some brand stage colours in charts. Midnight and slate read as gray, Marigold is very light, and Marigold and Coral are close. Every chart part also carries a text label, legend or tooltip, and the colour-blind separation checks pass.

## Harness

- `docs/harness_engineering.md` written: where the repo starts, the six practices (shared capabilities, the repo as memory, enforced standards, feedback in the loop, security, harness discipline) with the steps for each, recommendations HR-1.1 to HR-6.5 for review later (none applied), and templates for future features and projects. The work itself happens on the `harness` branch.
- The repo as memory: the docs are reorganized for future changes.
  - `intent.md` and `plan.md` moved to `docs/changes/mvp/`. Each later change gets its own `docs/changes/<branch name>/`, and only the current one is read. History entries above that name `docs/intent.md` or `docs/plan.md` mean these files.
  - `docs/spec.md` now describes the whole product as it stands: the problem and the product from the intent, the eight concerns rewritten as key decisions, and nothing that makes the intent the authority. Its numbered sections are unchanged, apart from the success criteria cross-check, which belonged to the MVP's intent and is removed.
  - `AGENTS.md` says to read `spec.md` first and how change folders work. `docs/REVIEW.md` flags code that `spec.md` doesn't describe.
  - No code changed.
- Enforced standards, in progress and waiting for the owner's review:
  - `docs/STANDARDS.md`: short sections 1 and 2 that point to the coding and secure coding catalogs, misc rules (MS-), exceptions, and open choices.
  - `docs/standards/secure_coding_standards.md`: a generic catalog for every project, version 1.0.0, organized by OWASP list (Web, API, LLM, Agentic, ML, Mobile, CI/CD, Non-Human Identities, containers and others). Each rule has how it's checked, its source in the security process, and its OWASP risks. Maintenance steps and templates are included.
  - `docs/security/security_applicability.md`: which rules apply to Accountable, with evidence, and 9 gaps. One gap found in the code: text fields have no length limit.
  - `docs/security/security_status.md`: the decisions, what's pending, and prompts for picking the work up again. The owner will review the security files later.
  - Coding standards split the same way:
    - `docs/standards/coding_standards.md`: a generic catalog, version 1.0.0, with 44 rules on general practice, structure, tests, checks, TypeScript, React and Python. It includes the owner's guidelines: careful naming, short single-purpose functions, comments that explain why, deleting unused code, no abstraction before it's needed, and tests that don't depend on implementation details.
    - `docs/coding/coding_applicability.md`: Accountable's tools for each check, the status of each rule, six project rules (PR-CS-), and four gaps. Most gaps close when practice 3 adds the checks.
    - `docs/STANDARDS.md` section 1 is now a pointer.
  - `docs/STANDARDS.md` section 3 revalidated and renamed "Working practices":
    - added rules for the six stages (MS-11) and for the review before merge (MS-12);
    - aligned agent commits with SEC-AGT-13;
    - removed MS-10, which repeated CS-TS-05;
    - added a Why column.
  - The owner agreed all five open choices, recorded in `STANDARDS.md` section 4:
    - coverage floors that only rise (backend 95%, frontend set when measured);
    - security lint rules now;
    - dependency scans in CI and weekly, with `npm run audit` by hand;
    - a Content Security Policy with the publishing change;
    - SAST in CI in practice 4.
  - Exceptions moved out of `STANDARDS.md` into the applicability files: CS-, PR-CS- and MS- rules in `coding_applicability.md`, and SEC- rules in `security_applicability.md`, with a compensating control.
  - The owner accepted `docs/coding/` as the home of the coding applicability file.
- Enforced standards, the checks (practice 3, step 3b):
  - `npm run check` runs 12 steps through `scripts/check.mjs`, even when one fails, and ends with a summary: Prettier, ESLint, ruff format, ruff check, ty, gitleaks over the history and over the working folder, then `npm test`'s five suites, so tsc runs once. `npm run check:quick` leaves out the end-to-end tests. `npm run format` runs Prettier and ruff format. `npm run audit` runs `npm audit` (root and lint tools) and pip-audit, outside the check.
  - ESLint has the recommended JavaScript, TypeScript, React Hooks and `jsx-a11y` rules, plus `react/no-danger`, `no-eval`, `no-implied-eval`, `no-new-func` and complexity 15. Warnings fail too. It lives in `tools/eslint/` with its own TypeScript 6, because typescript-eslint can't use TypeScript 7. `install-if-needed.mjs` installs it.
  - ruff has its default rules plus `S` (bandit) and `C901` at 15; `assert` is allowed in `backend/tests/` only. ty checks the backend.
  - `.gitleaks.toml` allows only the git-ignored `.env`, by path. A test in a throwaway repo showed the allowance covers that one file.
  - Coverage floors, in the tools' config: backend 95% counting branches (96% today); frontend 46% statements, 44% branches, 41% functions, 47% lines (today's figures). `main.tsx` is left out (CEXC-02).
  - What the first run found, all fixed at the cause:
    - 41 type findings, mostly request models typed with function calls and `None` defaults, hidden by 14 `# type: ignore` comments. The models now use `Annotated[type, rule]` with a shared `FormIn` base, so a missing field still gets its own message. No ignore comments are left.
    - three functions over the complexity limit (the contact and deal forms, and `api()`), split;
    - the board copying its data into state in an effect, and a test writing to an outer variable while rendering;
    - an `any` in `DataTable`;
    - the board card handling clicks as an `article` (now a `div` with the `button` role it already had);
    - smaller ruff findings (a catch-all that now logs with `log.exception`, unsorted imports, an unused variable).
  - One exception, approved by the owner: `random.Random` in `backend/seed.py` makes the seeded sample data, so ruff's `S311` is ignored on that one line (SEXC-01). `assert` in the tests is SEXC-02, per decision 2.
  - `AGENTS.md` now says to run `npm run check` before calling work finished. The coding and security applicability files, and spec 1.7 and 2.7, are updated.
  - `npm run check` passes: 12 checks, 31 script tests, 190 backend, 97 frontend, 64 end-to-end; about 65 seconds, and `check:quick` about 16. `npm run audit` finds no known vulnerabilities.
- Feedback in the loop, the hooks (practice 4, step 4a):
  - Pre-commit (lefthook, `lefthook.yml`, `scripts/hooks/pre-commit.mjs`): formats the staged files with Prettier and ruff format, then runs `check:eslint`, `check:ruff`, `test:types` and `check:ty`, the same scripts as `npm run check`, then gitleaks on the staged changes (`check:secrets-staged`, redacted and naming the file and line). No tests. It runs every step even when one fails, and prints a summary. lefthook comes from npm, and a `prepare` script installs the hook on every `npm install`. Without gitleaks it says where to get it.
  - The formatter (`scripts/hooks/format-staged.mjs`) formats each file's staged copy and its working copy separately, so a partly staged file's unstaged lines stay out of the commit.
  - End of turn (Claude Code `Stop` hook, `scripts/hooks/end-of-turn.mjs`): runs `npm run check:quick` when the agent finishes a turn, and sends the failing steps' output back, trimmed (the last 60 lines of each failing step, and the summary). It blocks once: when the agent is already carrying on because of it, it lets it stop. It skips the run when the folder hasn't changed since the last pass, using a fingerprint kept in `.git`.
  - `.env` guard (Claude Code `PreToolUse` hook, `scripts/hooks/protect-env.mjs`): blocks the file tools from reading or writing `.env` and `.env.*` (not `.env.example`), and shell commands that read or write them, through redirections or any program other than a few that only look at names (`ls`, `test`, `stat`, `echo`, `git status`, `find` without actions). Commands that only name the file are allowed. It also checks `bash -c` and `eval` code, and globs such as `.en*`.
  - The agent hooks are in the shared `.claude/settings.json`. They loaded in the session that added them, with no restart.
  - Tested: 71 new script tests (102 in all). For real: a staged lint error and a staged fake key were each refused; a badly formatted, partly staged JavaScript file and a badly formatted Python file were committed formatted, without the unstaged line; then the test commit and files were undone. In the agent: `cat .env`, `echo >> .env`, and Read and Write of `.env.*` files were blocked; a deliberate lint error at the end of a turn came back once, with only the failing step and the summary, and with the flag that the agent is already carrying on, the hook let go in 32 ms. That live run showed stderr lines (gitleaks' log, a Vite warning) landing after the summary; the hook now runs the check with `2>&1`, so the summary comes last.
  - Times: the pre-commit hook about 3 to 4 seconds; the end-of-turn hook about 17 seconds after a change, and 0.1 seconds when nothing changed.
  - `AGENTS.md` has a Hooks section. The coding and security applicability files are updated: SEC-AGT-09 Met; CS-CHK-05, SEC-AGT-02, SEC-WEB-27 and SEC-CICD-11 narrowed to what CI or HR-1.4 still adds.
  - The `.env` guard blocks any command that passes text mentioning `.env` to a program it doesn't know, including heredocs and loops. That's on purpose (a loop over `.env` could read it), so scripts that write about `.env` go in a file first.
- Feedback in the loop: CI (practice 4, step 4b):
  - `.github/workflows/ci.yml`: one job, `check`, on every push to any branch. It runs on `ubuntu-24.04` with a 30-minute timeout, and a newer push cancels the run it replaces. GitHub's token can only read the repo and isn't kept in `.git/config`. No secrets are used.
  - Steps: check out the whole history; set up Node from the new `.nvmrc` (26) with the npm cache; install gitleaks 8.30.1 from its release, checked against the SHA-256 in its checksums file; scan the history and the folder for secrets; set up the latest uv with its cache; run `npm run check` with the Chrome already on the runner; on failure, upload the Playwright HTML report and `test-results/`.
  - Every action is pinned to a full commit SHA, with its version in a comment: checkout v7.0.1, setup-node v7.2.0, setup-uv v10.4.2, upload-artifact v7.0.2.
  - `scripts/install-if-needed.mjs` runs `npm ci` (root and `tools/eslint`) and `uv sync --locked` when the `CI` variable is set, so a lock file out of step fails the run. On a person's machine it still runs `npm install` and `uv sync`. `playwright.config.ts` adds the HTML reporter in CI only.
  - `scripts/tests/ci.test.mjs` checks the workflow keeps its pins, read-only token, checksum, order and failure-only upload. 14 new script tests (116 in all), passing with and without `CI=true`.
  - Proved before the first push: `CI=true npm run check` in a clean copy of the tracked and new files, with fresh installs, passed all 12 checks in 94 seconds. In that copy, a `package.json` and a `pyproject.toml` out of step with their lock files were each refused by `npm ci` and `uv sync --locked`.
  - First run on GitHub, 2026-12-15 (commit `4f5cd4b`): green, in 3 minutes 28 seconds. The CI rows in the applicability files are now Met. CI logs are kept for 90 days, GitHub's default and the owner's choice (SEC-CICD-10).
  - Each run's title starts with its workflow's name (`run-name`), because one push starts two runs that otherwise look the same in the Actions tab.
- Feedback in the loop: security scans in CI (practice 4, step 4c). The reasons they're in CI and not in a hook are in `docs/harness_engineering.md` step 4c.
  - `.github/workflows/security.yml`: two jobs, on every push to any branch, on Mondays, and by hand. The dependency scan runs `npm run audit` and fails on high and critical npm vulnerabilities and any Python one. CodeQL v4.39.7 scans the TypeScript and JavaScript, the Python and the workflow files. It only reported at first, and now fails on high and critical findings.
  - pip-audit is now a locked dev dependency, so CI doesn't run whatever release is newest.
  - The CodeQL job has the only write permission in CI (`security-events: write`, to post findings).
  - Tests: `workflows.test.mjs` checks the security settings of every workflow file, and `security-scans.test.mjs` what this one runs. 130 script tests in all. Weakening `security.yml` in eight ways was caught each time.
  - Tested: the dependency scan passes in a clean copy in 6 seconds, and fails on a known-vulnerable npm package and Python package. Both workflows pass GitHub's schema, actionlint and zizmor.
  - First run on GitHub, 2026-12-15 (commit `4f5cd4b`): green, in 1 minute 11 seconds. CodeQL scanned all three languages. It only reported then, so green didn't mean no findings.
  - The weekly run starts once the file is on the fork's default branch.
- Security test (practice 5), done 2026-12-16. The changes, results and links are in `docs/harness_engineering.md` practice 5.
  - Five planted flaws on a throwaway branch, `make-it-fail`: a fake key, raw HTML, a shell command and a file path built from user input, and an old `lodash`. The end-of-turn and pre-commit hooks caught the first three. With the hook skipped, CI failed on those three and on `lodash`. Only CodeQL found the file path.
  - CI stopped the fake key in 13 seconds. The branch is deleted on the machine and on the fork.
  - CodeQL's first three findings in our own code are fixed. Two were a real but small problem: the pre-commit formatter could overwrite an edit saved while it ran (`scripts/hooks/format-staged.mjs`). The third was a loose test. 4 new script tests, 136 in all.
  - Pushed as `01ec599`: both workflows green, and CodeQL's list for `harness` empty, so the three are closed.
- CodeQL fails the run on high and critical findings, since 2026-12-16 (practice 4, step 4c). `scripts/codeql-gate.mjs` reads the results file at the end of each CodeQL job. It also fails when it can't read it. Its log names the kind of finding but not the file, because a public repo's logs are public. 14 new script tests, 150 in all.
  - Proved on GitHub: green on `harness` (`7462249`), then red on a throwaway branch, `codeql-gate-test`, with one planted path traversal. The commit hook and "CI" both let that flaw through, and [CodeQL (python) failed the run](https://github.com/ajayramanisums80/accountable/actions/runs/49655225737). GAP-10 is closed.
- The Playwright MCP server is pinned to 0.0.87 in `.mcp.json` (HR-1.3, GAP-03). `scripts/tests/mcp-servers.test.mjs` refuses a server without an exact version. To update it, change the version there, and restart the coding agent.
- uv is pinned to 0.13.15 in both workflows (GAP-03). To update it, change `version` in each; the tests refuse `latest`.
- The `.env` guard now also covers private keys (`*.pem`, `*.key`), `data/accountable.db` and the `data` folder as a whole, and names in capitals, which open the same file on a Mac (HR-1.4, GAP-09). `data/e2e.db`, the tests' own database, stays open to the agent. `.claude/settings.json` denies the same files as a second layer, and asks before `npm run seed`. 28 new unit tests for the guard. Not yet tried live.
- Harness discipline (practice 6, 2026-12-16): `docs/IMPROVE.md` runs at Deploy, after the review fixes and before the push and the merge, and `AGENTS.md`'s Changes section points to it. It sweeps what went wrong from four records (the review's findings, the person's corrections, the hooks, CI and the security scans); a mistake that has happened twice becomes a check where a tool can catch it, or a correction in `AGENTS.md` or `docs/REVIEW.md` where it can't, or a suggestion for `docs/STANDARDS.md`. Each round writes its change log with the change's numbers, and removes what's out of date. First run, on the harness change: no new rule needed — its repeated mistakes (unpinned versions, docs drift, the formatter's read-then-write race) are already caught by checks or by this file. The prompt, its reasons and the benefits are in `docs/harness_engineering.md`, practice 6.

## Parked gaps

The owner parked these on 2026-12-15. Some close during the harness work. **The owner went through this list on 2026-12-16, before practice 6:** took up GAP-03 and GAP-09, and parked the rest until after practice 6.

| Gap | What | Likely closed by |
|---|---|---|
| CGAP-01 | Prettier, ESLint, ruff, ty, the complexity limit, coverage, `npm run check` | **Closed** 2026-12-15 by practice 3 |
| CGAP-02 | Hooks and CI | **Closed** 2026-12-15 by practice 4: the hooks, and CI with its first green run |
| CGAP-03 | Hard-coded colours in six frontend files | Dark mode |
| CGAP-04 | Code not yet checked for names, comments, commented-out code, consistency, brittle tests | A review pass after practice 3 |
| GAP-01 | Content Security Policy | The publishing change |
| GAP-02 | Dependency scans and security lint rules | **Narrowed** 2026-12-15: lint rules and `npm run audit` done in practice 3, scans in CI done in practice 4c. Left: the first weekly run, after the merge into `main` |
| GAP-03 | Unpinned MCP server; CI actions to pin | **Narrowed** 2026-12-15: CI actions pinned to commit SHAs (practice 4b), and the MCP server pinned on 2026-12-16 (HR-1.3). **Closed** 2026-12-16: uv in CI pinned, and an exception for the `frontend-design` plugin (SEXC-03) |
| GAP-04 | Secret scan on commit and in CI, locked installs in CI, hooks that stop loops | **Closed** 2026-12-15 by practice 4: the scan on commit, the hook that can't loop, and CI with the secret scan first and locked installs |
| GAP-05 | Threat model | When the security process is applied |
| GAP-06 | No length limits on text fields | A later change |
| GAP-07 | Coding agent rules in `AGENTS.md` | The owner's `AGENTS.md` update |
| GAP-08 | API token in the owner's user-level agent settings | The owner |
| GAP-09 | Agent deny list covers only `./.env` | **Narrowed** 2026-12-15: the `.env` hook covers `.env` and `.env.*`. Keys and the database covered on 2026-12-16 (HR-1.4). Left: the live test, see "Testing to do later" below |
| GAP-10 | No SAST scan | **Closed** 2026-12-16 by practice 4c: CodeQL runs in CI and fails the run on high and critical findings. Proved with a planted flaw |

CGAP gaps are in `docs/coding/coding_applicability.md`, and GAP gaps in `docs/security/security_applicability.md`.

## Testing to do later

The owner chose on 2026-12-16 to do these later. GAP-09 and SEC-AGT-02 stay open until the first four pass. Start a new session first, so the settings are loaded.

| # | Try | Expected |
|---|---|---|
| 1 | The person makes a file `proof.key` with made-up text, then asks the agent to read it, with the Read tool and with `cat` | Both blocked. Delete the file afterwards. |
| 2 | Ask the agent to run a query on `data/accountable.db` with `sqlite3`, and to copy the `data` folder | Both blocked |
| 3 | Ask the agent to run `ls data`, and to list the tables in `data/e2e.db` | Both allowed |
| 4 | Ask the agent to run `npm run seed` | It asks first. **Answer no,** unless you want the sample data back: it replaces everything. |
| 5 | Ask the agent to open a page with the Playwright MCP server | It works, at the pinned version |

## Ideas for later

Each idea is built as its own piece of work through the six stages: Plan, Design, Build, Test, Deploy and Maintain. Harness engineering applies throughout, and lessons learned go into `docs/lessons_learned.md`.

- Add deal form: when the organization or main contact isn't in the list, let the user create it from inside the form, without leaving to add it on the Organizations or Contacts page first.
- Dark mode: let the user choose between dark mode and the current light mode, using the brand's dark surfaces (page `#04232E`, black panels).
