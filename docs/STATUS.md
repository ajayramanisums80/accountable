The MVP is built: all nine phases of `docs/plan.md` are done and `npm test` passes. The dashboard and pipeline have been compared with the chosen mockup and brought in line with it. Next is the rest of the course's Test stage: the check in other browsers, the walkthrough by eye, and the owner's sign-off.

## How to run it

### What you need first

- **Node.js 24 or later**, from https://nodejs.org (the LTS download is fine).
- **uv**, the Python package manager, from https://docs.astral.sh/uv/getting-started/installation/. uv installs Python 3.12 for you.
- **Google Chrome**, from https://www.google.com/chrome/. The app also works in current Edge, Firefox and Safari.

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
- `npm test` runs every test: a TypeScript type check, the start scripts, the backend, the frontend, and end-to-end tests in Chrome. It runs all five even when one fails, ends with a summary, and exits with 1 if any test failed. The tests use their own ports and database, so they never touch your data, and they can run while the app is running.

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
- Worth knowing: the palette validator flags some brand stage colours in charts. Midnight and slate read as gray, Marigold is very light, and Marigold and Coral are close. Every chart part also carries a text label, legend or tooltip, and the colour-blind separation checks pass.
