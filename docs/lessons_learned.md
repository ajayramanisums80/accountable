# Lessons learned: planning a project before writing code

These lessons come from planning the Accountable MVP, a small sales CRM, from the first intent to a plan ready to build. Each review round found gaps that would have cost far more to find during coding or after release. They are written to apply to any project, including an MVP, with an example from Accountable for each one.

**How to use this file**
- Follow the workflow in section 1. Don't skip a gate.
- Use the lessons in sections 2 and 3 as review prompts at each stage.
- Copy the checklist in section 4 into a new project and tick it off.
- Ask the questions in section 5 at every review.
- When you learn something new, add it here, so the next project starts ahead.

## 1. The workflow

| Stage | What you produce | Gate before moving on |
|---|---|---|
| 1. Intent | `docs/intent.md`:<ul><li>the problem;</li><li>the outcome;</li><li>users;</li><li>constraints;</li><li>what's out of scope;</li><li>success criteria;</li><li>open questions.</li></ul> | The owner has been interviewed until nothing is unclear. Every success criterion traces back to the problem, and every part of the problem has a criterion. Conflicting answers are resolved. |
| 2. Spec | `docs/spec.md`: requirements and design, with concerns listed at the top, each with a recommendation. | The owner has answered every concern. A second review of the spec against the intent, line by line, finds nothing missing. |
| 3. Mockups | Three different designs of the main screens, built on the same sample data, each with a screenshot. | The owner has chosen one. The choice and its reasons are recorded in the spec, and anything the mockup adds or leaves out is resolved in the spec. |
| 4. Plan | `docs/plan.md` with four sections:<ul><li>files that change;</li><li>order of work, in phases;</li><li>risks;</li><li>proof (the unit and end-to-end tests).</li></ul> | A coverage map links every requirement to where it's built and the test that proves it. Every command in the plan has been run. The code structure has been reviewed for future growth. |
| 5. Build | Code, phase by phase. | Each phase's tests pass before the next starts, and `docs/STATUS.md` says what now works. |
| 6. Test and sign-off | Automated tests, a walkthrough by eye with screenshots, and the owner's sign-off. | The owner signs off. Passing tests alone isn't enough. |

Before any of this, create a branch for the work. Accountable's planning happened on `main` by mistake and had to be moved.

## 2. Lessons by stage

### 2.1 Intent

1. **Success criteria must prove the problem is solved, not just that features exist.**
   - What happened: Accountable's first eight criteria all checked features. None checked the problem's own words, "at a glance" and "what happened last with a customer".
   - What to do: take each phrase of the problem statement and name the criterion that proves it. Make at least one criterion measurable from the user's side, such as "each of the five questions is answered within two clicks of the dashboard".

2. **Plan for more than one interview round.**
   - Each of Accountable's three rounds found new gaps: delete behaviour, state rules, required fields, formats and sign-off.
   - Stop when a round finds nothing new.

3. **Resolve conflicting answers on the spot.**
   - What happened: "deleting a company unlinks its contacts" conflicted with "a contact must have a company".
   - What to do: ask a follow-up and record the resolution. Here it became "flagged, and required at the next save".

4. **For every link between records, ask what happens on delete and on reassignment.**
   - Delete: keep, unlink, or delete the linked records?
   - Reassignment: what happens to records linked to the old owner? For example, a contact moving company while they're on open deals.

5. **Any figure that depends on the past needs the past stored.**
   - What happened: a cumulative sales funnel needs to know the stage a lost deal was lost from, so stage-change history had to be kept.
   - The same goes for the sample data: it needs the history too.

6. **Say what sample data must look like.** Even an MVP needs it to be:
   - realistic, with every state present;
   - dated relative to the day it's created, so a fresh start always looks current;
   - deterministic, so it's the same every time;
   - consistent with the app's own rules;
   - easy to reset with one command.

7. **Define "done" to include people.**
   - A walkthrough in a real browser, with screenshots, then the owner's sign-off.
   - Tests are necessary, not sufficient.

8. **Write the out-of-scope list explicitly.** It stops scope creep later, including from mockups.

9. **Ask about the constraints people forget:**
   - prerequisites and how they're installed;
   - operating systems;
   - working offline;
   - browsers;
   - currency, date and number formats;
   - what "today" means;
   - persistence across restarts.

### 2.2 Spec

1. **Put concerns at the top, each with a recommendation.**
   - The owner can then accept or change each one quickly, and the rest of the spec can already follow the recommendation.
   - Record the decisions where the concerns were.

2. **Check brand colours for contrast with numbers, not by eye.**
   - What happened: the brand paired white text with Cerulean (3.96:1) and Raspberry (3.62:1). Normal text needs 4.5:1.
   - What to do: define darker shades as text-on-fill tokens, and keep the bright brand colours for chart marks and large shapes.

3. **Count the categories against the palette.**
   - What happened: six pipeline stages, but five brand colours, and the fifth was also the alert colour.
   - What to do: decide the mapping in the spec, and keep the alert colour for things that need action.
   - Give each colour one meaning across every screen and chart. "Won" ended up in two colours until a review caught it.

4. **Check every external resource against the offline requirement.**
   - What happened: brand fonts from Google Fonts would have broken offline use.
   - What to do: bundle fonts and assets with the app.

5. **Walk every state transition, including the awkward ones:**
   - a record created directly in an end state, such as a deal added straight into Lost;
   - a record moved back out of an end state;
   - a linked record that changed in the meantime, such as reopening a won deal whose contact has since moved company;
   - automatic values versus required fields. A close date set automatically on Won clashed with close date being required in the add form. The fix was to prefill the form with the automatic values.

6. **Make automatic history entries distinct and read-only.** Then the history stays true, and users can tell what they wrote from what the system wrote.

7. **Don't allow inputs that distort derived figures.** A future "when it happened" date would have put the record at the top of a "last activity" sort.

8. **Every action needs a target.** Logging an activity from a company's page had nothing to attach to, until an "About" picker was added.

9. **Turn ambiguous words in the intent into explicit decisions.** "A visual of the pipeline" could have meant the funnel or a snapshot by stage. The owner chose to have both.

10. **Do a second review of the spec against the intent, line by line.**
    - Accountable's second review found twelve more items, among them tests that could touch real data, offline starts after the first install, and the sample data breaking the rules.

11. **Describe the unhappy paths:**
    - empty lists and charts;
    - failed saves;
    - the server not running;
    - what the user sees in each case.

12. **Note anything that grows without limit,** such as closed-deal columns. Accept it for now or limit it, but decide.

13. **Make future moves cheap now, at no extra cost:**
    - no database-specific features;
    - all tables in one place;
    - known later work (sign-in, more users, deployment) recorded as open questions.

### 2.3 Mockups

1. **Use the same sample data in every mockup,** so people compare designs, not data. Make the figures add up; reviewers notice when they don't.

2. **Screenshot every mockup and inspect it before showing it.** This caught:
   - wrapping labels;
   - a tooltip covering the line it described;
   - unbalanced columns;
   - small white text on a colour that fails contrast.

3. **Mockups must follow the spec's rules too,** such as full money amounts on cards, with shortened amounts only on chart axes.

4. **Size the sample data for the charts.**
   - What happened: 40 deals gave 0 to 2 won deals a month, so the bar chart looked thin.
   - What to do: decide whether to raise the sample size before building.

5. **Record the choice and the reasons in the spec, then reconcile:**
   - what the mockup adds, such as a new figure: a win rate needed a definition;
   - what the mockup shows that's out of scope, such as search boxes. Leave those out on purpose and say so.

6. **Mockups may use the internet; the app may not.** Don't copy a font link from a mockup into an offline app.

### 2.4 Plan

1. **Build a requirement coverage map.**
   - It links every requirement to where it's built and the test that proves it.
   - What happened: Accountable's first plan looked complete but missed 17 requirements. Examples: filters surviving a refresh, the back button, a failed save rolling back, and clicking a card opening the record.

2. **Validate the plan as the builder would, and run the commands it names.**
   - What happened: `node --test scripts/tests/` fails on Node 26, which needs a quoted file pattern.
   - Check that tool flags exist in the installed versions, such as `uv run -m`.

3. **Look for bootstrapping problems.** A start script can't use a package that the same script is about to install. Use built-in modules until the install step has run.

4. **Make test rules compatible with expected failures.**
   - What happened: "any browser console error fails the test" would have failed correct tests, because Chrome logs every 4xx response and every blocked request as an error.
   - What to do: let a test declare the failures it causes on purpose.

5. **Tests must never touch real data:**
   - give them their own ports and database;
   - never reuse a server that's already running;
   - put test-only routes, such as a reset route, behind a test-mode setting.

6. **Keep one source for anything both frontend and backend need,** such as stage names and probabilities in a shared JSON file, with a test on each side.

7. **One clock:**
   - one module reads the system time;
   - backend tests fix "today";
   - end-to-end tests read the server's date, never the test machine's.

8. **Write the API fields that a form's behaviour implies,** even when the spec doesn't name them. Examples: "the user typed this value" flags, and a "confirm" flag for a warning that needs a second save.

9. **Bring the project's own rules into the plan's steps.** For example, "add Python packages with `uv add`" and "update `docs/STATUS.md` after each phase", so a fresh session follows them.

10. **Check what the dev tools don't check.** Vite doesn't check TypeScript types while the app runs, so add a build or type-check step.

11. **Plan around what the test harness can't do.**
    - Playwright can't restart the servers it manages in the middle of a run, so a restart test runs its own server.
    - To test "server down", block the requests instead of killing the server.

12. **List what isn't automated** (the look, the walkthrough, other browsers) and when it's checked by hand.

### 2.5 Code structure

1. **Organise by feature, not by technical layer.**
   - What happened: a draft with one `schemas.py`, one `records.py` and one `figures.py` for everything would have grown into very large files. Every new feature would edit them, and people working in parallel would clash.
   - What to do: give each feature one place for its models, rules and routes.

2. **A few clear rules beat extra layers.**
   - Features read each other's data through the tables, not each other's code.
   - Only one shared module (the timeline/activity module in Accountable), which imports no feature itself.
   - No service, repository or base classes, and no generic helpers, until a real need appears.

3. **Write down the growth path:** a feature file becomes a folder when it passes about 400 lines, and not before.

4. **Frontend:**
   - one folder per feature;
   - a `components/` folder only for generic UI;
   - features may use each other's pieces, such as a contact form on a company page.

5. **Test the structure rules where it's cheap.** For example: the shared module imports no feature, and every feature's routes are wired into the app.

6. **Check what adding the next feature would touch.** If it means editing many shared files, the structure needs work.

### 2.6 Process

1. **Branch before you start.**
2. **Update `docs/STATUS.md` after every piece of work,** not only at the end.
3. **Commit at each gate with a clear message,** such as "Plan: intent.md agreed", "Design: spec.md" or "Build: plan.md".
4. **Leave documents with a fixed purpose alone.** Accountable's `README.md` belongs to the course.
5. **Write in plain language.** Short sentences, no jargon, no clever phrasing. People act on what they understand.
6. **At every review, ask:**
   - What could this break?
   - Which step is riskiest?
   - What did we decide against, and why?

## 3. Technical gotchas

These applied to Accountable's stack (Node, React with Vite, Python with FastAPI and uv, SQLite, Playwright). Most carry over to similar stacks.

| Tool | Gotcha | Do this |
|---|---|---|
| Node 26 test runner | `node --test folder/` fails with "Cannot find module". | Pass a quoted file pattern, such as `node --test "folder/*.test.mjs"`. Node expands it on every system. |
| Chrome with Playwright | Every 4xx or 5xx response and every blocked request is logged as a console error. | If tests fail on console errors, let each test declare the failures it expects. |
| Playwright `webServer` | `reuseExistingServer` can attach tests to your running dev server and your data. A managed server can't be restarted mid-run. | Set `reuseExistingServer: false` with separate ports and a separate database. Run your own process for restart tests. Simulate "server down" by blocking requests. |
| Vite | It doesn't check TypeScript types while serving. | Run `tsc -b` in the build script, and run the build as a step. |
| Vitest with jsdom | `ResizeObserver` is missing, and chart and drag-and-drop libraries need it. | Stub it in the Vitest setup file. |
| SQLite | Foreign keys are off by default, and only one writer is allowed at a time. | Switch foreign keys on in a connection hook. Set a busy timeout so requests wait instead of failing. |
| SQLAlchemy Core | It has no construct for SQLite's `PRAGMA`. | Allow that one raw statement, and say so in a comment, if the project bans raw SQL. |
| uv and pytest | An app with no build system isn't installed as a package, so tests can't import it. | Set `pythonpath = ["."]` in pytest's settings. |
| npm scripts on Windows | Shell syntax differs between systems. | Use Node scripts for anything non-trivial. `&&` works everywhere. Use `shell: true` when spawning on Windows. |
| A first-run install script | It can't use packages it hasn't installed yet. | Use built-in modules until after the install step, then load packages with a dynamic `import()`. |
| Offline starts | `npm install` and similar can reach for the network even when nothing changed. | Skip installs when a hash of the lock files matches a stamp from the last install. |
| Web fonts | Google Fonts and other CDNs need the internet. | Bundle fonts with packages such as Fontsource. |
| Brand colours | Brand-approved text-and-fill pairs can fail contrast rules. | Compute the contrast ratio for each pair. Keep a separate token for text on each fill. |

## 4. MVP minimum checklist

Copy this into each new project. Every item applies even to an MVP. Most cost little to decide early and a lot to retrofit.

**Problem and success**
- [ ] The problem is stated in plain words.
- [ ] Every phrase of the problem maps to a success criterion, and every criterion maps back.
- [ ] At least one criterion is measured from the user's side, such as clicks or time to an answer.
- [ ] "Done" includes a walkthrough by eye and the owner's sign-off.
- [ ] In-scope and out-of-scope lists.
- [ ] Users, and other systems involved.
- [ ] Open questions for later work, such as sign-in, more users and deployment.

**Data and rules**
- [ ] For every record type: its fields, which are required, their formats, and what must be unique (and whether case matters).
- [ ] For every link between records: what happens on delete, and on reassignment.
- [ ] For every status or stage: entering it, leaving it, being created in it, and reopening.
- [ ] Records left incomplete by a delete are flagged, and it's clear what the user must do.
- [ ] Any figure that needs history has that history stored. Automatic history entries are read-only and look different.
- [ ] Created and updated times on every record.
- [ ] What "today" means, plus the time zone, date format, number format and currency.
- [ ] Inputs that would distort figures are refused, such as future dates for past events.

**Screens**
- [ ] Every screen has its own URL. Refresh, the back button and direct links work.
- [ ] Tables: search, sort, filters, and an empty state.
- [ ] Forms: required fields, plain error messages, and duplicate handling with a link to the existing record.
- [ ] Destructive actions ask first and say what will happen to linked records.
- [ ] Empty, loading, failed-save and server-down states.
- [ ] Colour contrast checked with numbers. Each colour has one meaning everywhere.
- [ ] Supported browsers and screen sizes.

**Running it**
- [ ] Prerequisites listed, with where to get them.
- [ ] One start command that works on every target system, checks ports, and explains itself on a first install.
- [ ] Works offline after the first install, if that's a requirement, with no CDN fonts or scripts.
- [ ] Sample data that is realistic, deterministic, dated relative to today, consistent with the rules, has every state present, and is dense enough for the charts.
- [ ] One command to reset to the sample data.
- [ ] Changes survive a refresh and a restart.
- [ ] `docs/STATUS.md` explains how to run it, written for a non-technical person.

**Testing**
- [ ] Unit tests for every rule, and end-to-end tests for every success criterion.
- [ ] Tests use their own ports and database, and never reuse a running server.
- [ ] A fixed clock in unit tests. End-to-end tests use the server's date.
- [ ] Console errors fail end-to-end tests, except failures a test declares on purpose.
- [ ] A coverage map: requirement, where it's built, and which test proves it.
- [ ] A list of what's checked by hand, and when.
- [ ] Every command in the plan has been run once before the build starts.

**Structure and the future**
- [ ] Code organised by feature, with a few written rules for how features meet.
- [ ] No extra layers or generic helpers before they're needed.
- [ ] One source for constants shared between frontend and backend.
- [ ] No database-specific features. All tables are defined in one place.
- [ ] A check of what adding the next feature would touch.

**Process**
- [ ] Work on a branch.
- [ ] `docs/STATUS.md` updated after each piece of work.
- [ ] A commit at each stage gate.
- [ ] The project's own rules (for example in `AGENTS.md`) built into the plan's steps.

## 5. Review questions

Ask these at every gate. Each one found a real gap on Accountable.

1. Does every success criterion trace to the problem, and every part of the problem to a criterion?
2. For each record: what happens when it's deleted, reassigned, created in an end state, or reopened?
3. Which figures depend on history, and is that history stored, including in the sample data?
4. Can the user act from every place the screens suggest, and does every action have a target?
5. What does the user see when there's nothing to show, when a save fails, and when the server is down?
6. Do any automatic values clash with required fields?
7. Could any test ever touch real data?
8. Have we run every command the plan names, on the versions we'll actually use?
9. Does any test rule fail on behaviour that is correct and expected?
10. Which shared files would the next feature have to edit?
11. What does the mockup show that the spec doesn't, and what does the spec say that the mockup doesn't?
12. What did we decide against, and is the reason written down?
