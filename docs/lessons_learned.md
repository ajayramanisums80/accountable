# Lessons learned: planning a project before writing code

These lessons come from planning and building the Accountable MVP, a small sales CRM, and from the harness work that followed it: the checks, hooks and CI around the code. Each review round found gaps that would have cost far more to find during coding or after release. They are written to apply to any project, including an MVP, with an example from Accountable for each one.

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

### 2.7 Build

1. **Check every library's installed major version before writing code against it.**
   - What happened: npm installed TanStack Table 9, React Router 8, Vite 8 and TypeScript 7, all newer than the examples most people know. Table 9 has a different setup from version 8.
   - Do this: after installing, read each main library's README, migration guide or type definitions. Many now ship a short guide in the package itself.

2. **No two file names in the same folder may differ only in capital letters.**
   - What happened: the plan named `DealForm.tsx` next to `dealForm.ts`, and `Board.tsx` next to `board.ts`. Mac and Windows disks treat these as the same file, so the imports clashed.
   - Do this: check the plan's file names for this before coding, and pick names that differ in words.

3. **Run the app and look at every screen after each phase, not only the tests.**
   - What happened: screenshots caught a broken sidebar item, phone numbers wrapping in tables, the board's last column cut off, and sample activities at 2 AM. The tests passed on all of them.

4. **When a test fails, prove the cause before changing anything.** Each failure in this build had a different root cause:
   - the test read the page before it had re-rendered;
   - a real bug, where two URL updates in a row undid each other;
   - a drag library that starts listening one frame after the first key press.

   Read the error context or reproduce it in a small script, then fix the cause, whether it's in the test or the code.

5. **Keep a scratch copy of the app running on spare ports** with a database of its own, for screenshots and debugging. It never touches the test or real data.

6. **Try the start command from a fresh copy before calling it done.** Copy only the project's own files to an empty folder and run the one command. Then check that a second start installs nothing, that a busy port gives its message, and that stopping stops everything.

7. **Record every departure from the plan in the plan itself,** with the reason, so the plan still describes the code.

8. **Check the chart colours with a validator, not by eye.** It found brand colours that read as gray or sit too close together. Where the owner has already fixed the colours, keep them, and make sure every coloured mark also has a text label, a legend or a tooltip.

9. **Make the one test command run every suite and fail when any test fails, and prove it with a deliberate failure.**
   - What happened: `npm test` chained the suites with `&&`, so a failure in an early suite stopped the run and hid whether the later ones passed.
   - Do this:
     - run each suite to the end, print a summary, and exit with 1 if any suite failed;
     - include the type check, since test runners such as Vitest and Playwright run TypeScript without checking its types, and cover the test code as well as the app;
     - make each test tool refuse a test left marked "only" (Playwright `forbidOnly`, Vitest `allowOnly: false`), because one would quietly skip the rest;
     - then add a failing test to two suites for a moment and check that the run reports both, keeps going, and exits with 1;
     - write the command in the agent instructions file, so every later change is checked the same way.

10. **Compare the app with the mockup at the same width and with the same data.**
    - What happened: the app had been checked against the mockup by eye, at a different width. A proper comparison, with both shot at 1600 pixels side by side, still found a shorter chart, missing markers, different icons, a funnel percentage worked out from counts where the mockup used values, and sample data that made panels half empty.
    - Do this:
      - render the mockup's own HTML and the app at one width, on spare ports with a fresh copy of the sample data, and put them side by side;
      - make the sample data reproduce the mockup's main figures, so any difference left is design, not data;
      - for each difference, check the spec first: where the spec chose differently on purpose (a left-out search box, a set number of entries), leave it and write down why.

### 2.8 Code review and security

1. **Review against a written policy, one pass per concern.** A short `REVIEW.md` sets the passes (bugs, security, matching the spec and plan), what counts as blocking, and that the reviewer reports without changing code. Separate passes find different things: here, the bugs pass found a wrong figure, the security pass a missing host check, and the spec pass out-of-date docs.
   - When there's no branch to compare, say which commits were reviewed, and say which files were read closely and which only skimmed.

2. **Prove each finding before reporting it.** Run a short script against a throwaway database to reproduce it, and drop anything you can't reproduce or show in the code. Before fixing, run the new test once without the fix to see it fail.

3. **Figures shown side by side must agree, including after a record leaves an end state.**
   - What happened: a deal moved from Won to Lost still counted as won in the funnel, so the funnel said 13 won where the chart beside it said 12. The spec's rule ("counts up to the stage it was lost from") didn't cover being lost from Won.
   - Do this: for every pair of figures on one screen, write a test that they match. Walk every rule through each way out of an end state.

4. **A local-only app still needs a host check.**
   - What happened: the backend listened only on `127.0.0.1`, which felt safe. But a DNS-rebinding page can reach it through the user's own browser, under the attacker's host name, and read every record.
   - Do this:
     - answer only to the host names the app is served under;
     - refuse changes whose `Origin` header names another site;
     - keep CORS off unless a named origin needs it, and never use `*`;
     - read the allowed names from one setting that every server uses (here the backend and Vite).
   - Write down how to add a real domain name, and that these checks don't replace sign-in.

5. **Unexpected errors answer in the API's own error format.** A framework's default crash page is plain text. A frontend that reads plain-text 5xx answers as "the server is down" then tells the user something false. Send a short message to the page and the details to the log.

6. **Every number input has an upper limit that fits where it's stored.** Without one, a huge value overflows a 64-bit database column and the save crashes. Use the same limit and message in the form and the API.

7. **Decide what an update does with fields it leaves out.** Model defaults filled them in silently, so an edit without a time moved the record to "now". Either require every field, or keep the saved value for any field the request didn't send.

8. **Docs drift when tooling changes after the plan.** Changing how `npm test` works left the spec and plan describing the old command. After any change to scripts or settings, search the docs for the old wording.

9. **Review the fixes too.** A second review of the first review's fixes found the new origin check looser than it looked (it ignored the port and scheme), and a wildcard setting that broke saving. A fix is new code and gets the same passes.

10. **Compare the full origin with the request's own address.**
    - What happened: the first origin check accepted any page whose host name was allowed. So `http://localhost:3000` counted as the app's own page, and on a published domain so would a plain `http://` page.
    - Do this: the app's own page is exactly the scheme, host and port the request was sent to: `Origin` equals the scheme plus the `Host` header. Behind a reverse proxy, take the scheme from the proxy's `X-Forwarded-Proto`, and trust that header only from the proxy itself.

11. **Check security settings when the server starts, and refuse values that switch a check off.** A bare `*` in an allowed-hosts list turns the host check off. A wildcard one component understands and another doesn't breaks things quietly. Refuse such values with a message that names the setting and the entry, and test both refusals and accepted values.

12. **When several servers read one setting, give them one set of rules and test each.** The backend and the dev server wrote host wildcards differently. A small reader on each side with the same rules, and tests on both, keeps them in step.

13. **Answer errors inside the CORS layer.** A framework's outermost error handler often sits outside CORS, so a page on an allowed origin gets a CORS error in place of the message. Catch route errors in a middleware inside CORS, and keep the outer handler as a last resort.

14. **Apply the project's own structure rules during fixes too.** A fix pushed a module past the agreed size limit, so it became a folder then, with re-exports so callers didn't change. After a split, check for undefined names as well as unused ones: a missing import only shows when that code runs.

### 2.9 Harness: the repo as memory

1. **After the first build, split product docs from change docs.**
   - What happened: the MVP's spec said the intent wins where they differ. That works for one build. But once a second change starts, a single `intent.md` and `plan.md` describe one change, not the product.
   - Do this:
     - make `spec.md` the description of the whole product as it stands, and the authority;
     - give each change a folder, `docs/changes/<branch name>/`, with its own `intent.md` and `plan.md`;
     - have each change update the spec at Design, so the spec's diff is the design;
     - have agents read the spec first and only the current change's folder, so old intents and plans don't steer new work.

2. **Bring the problem into the spec.** Once the intent is history, the spec is the only place that says why the product exists. Move the problem statement, the users and the constraints into it, and say how the product answers each part of the problem.

3. **Turn resolved concerns into numbered decisions.** "Concern 4, recommendation accepted" reads as a conversation. "Key decision 4" reads as a fact about the product. Keep the numbers, so existing references still work.

4. **Keep section numbers stable when rewriting a spec.** Code comments, tests and plans cite sections such as "spec 2.5". Add new material in a new unnumbered section, or at the end, and search the code for references before renumbering anything.

5. **Moving a doc moves its references too.** Search every file for the old path, and use `git mv` so history follows the file. Leave dated history entries as they were, with one note saying where the files went.

6. **Make the review catch undocumented code.** A review pass that flags code the spec doesn't describe keeps the spec complete: either the spec is updated in the same change, or the code goes.

### 2.10 Harness: enforced standards

1. **Keep generic rules apart from what applies to one project.**
   - What happened: the first secure coding section mixed rules for any project with Accountable's details, such as its settings names and test files.
   - Do this:
     - keep one generic catalog of rules for every project;
     - keep a per-project applicability file that says which rules apply, how each is met, and the evidence;
     - keep a short record for each change.

   The rules stay stable while a project's applicability grows with it.
2. **Map every rule to the OWASP risks it reduces, and every risk to its rules.** A risk table for each list shows at a glance which risks have no rule. A column for each rule's source keeps it linked to the wider security process.
3. **Check standards' editions before citing their IDs.** The OWASP LLM Top 10 was re-ranked in 2026, and Excessive Agency moved from LLM06 to LLM03. Mapping to the old IDs would have pointed rules at the wrong risks. Record when each edition was last checked, and where.
4. **Use progressive disclosure for standards.** The file read on every change stays short and says when to read the long catalog. Agents don't always open a linked file, so name the situations that need it.
5. **Write the applicability against the real code.** Checking each rule against the code found a gap a reading of the docs wouldn't: text fields had no length limit, and SQLite ignores the column size that Postgres would enforce.
6. **Version a catalog that many projects depend on.** IDs are never reused, retired rules stay marked, and each project records the catalog version it was checked against, so it can see when it's behind.
7. **Use one pattern for every standard.** Coding standards follow the same split as security: a generic catalog with rules written for any stack, and a project file that names the tools, the evidence and the project's own rules. A team learns the pattern once, and a new project starts from the templates.
8. **Give tests a rule against brittleness.** "Test behaviour through public interfaces, not implementation details" belongs in the standards from the start. Without it, tests break on every refactor and get loosened until they test nothing.
9. **Keep exceptions next to the rule's status, and tell them apart from gaps.** A gap is a rule that will be met. An exception is a rule deliberately not followed, with approval, a reason, a review date and, for security, a compensating control. Both belong in the project's applicability file, beside the rule they're about, not in the short standards file.
10. **Revalidate a draft's rules against what exists.** The first draft pointed rules at checks that didn't exist yet (a UI check, the improvement step), repeated a rule from another catalog, and contradicted a rule about agent commits. Before a rule is accepted, check that its "Checked by" exists or is planned, and search the other catalogs for duplicates.
11. **Measure before setting a coverage floor, and measure the right files.** Counting the test files themselves gave 99% for the backend; the app code alone was 97%, and 96% counting branches. Leave tests and test helpers out of the measurement, put the floor in the tool's config so every test run enforces it, and remember that a text coverage report may hide files at 100%: read the totals from the summary.
12. **A new type checker finds the ignores that hid real problems.** Fourteen `# type: ignore` comments were covering request models typed with function calls and required fields defaulting to `None`. Fixing the types (`Annotated[type, rule]`, with a shared base that treats a missing field as empty) removed every ignore and kept each field's own error message. When a check is added, treat existing ignore comments as findings too.
13. **Read a linter's advice in the framework's context.** A rule asked for `TypeError` instead of `ValueError` in two input validators, but the validation library only turns `ValueError` into a field message; a `TypeError` would have become a server error. The fix was to fold the type check into the value check, not to follow the advice or switch the rule off. Run the tests after every lint fix.
14. **Check that the lint tools can run on the project's compiler version.** TypeScript 7 has no JavaScript API, and typescript-eslint needs one. As a workspace, its packages were hoisted next to TypeScript 7 and failed, so ESLint got its own install folder with TypeScript 6, installed by the same install script. Call the tool by its path: `npx eslint` at the root quietly downloaded a different major version.
15. **A tool's default rules change between versions.** ruff 0.17's defaults included rules (such as `BLE`, `TRY`, `FURB`) that older guides don't list. Check what's actually on (`ruff check --show-settings`), and let the lock file pin the version so the set doesn't change under you.
16. **Prove a secret scanner's allowance with a fake secret.** The folder scan reads git-ignored files too, which is why `.env` needs an allowance at all. A throwaway repo with the same made-up key in `.env`, `sub/.env` and another file showed the allowance matched only the one file. Run scans with redaction, so a real secret never lands in a log.
17. **Ask before an exception, and make it as narrow as the problem.** One seeded random generator for sample data tripped the "secure random" rule. The owner approved an exception on that one line, with a comment naming it, so the rule still guards every other use, such as a sign-in token later.
18. **A summary runner beats `&&` for every command that runs several steps.** The same function that runs the test suites now runs the checks and the dependency scans, so each prints every result. `a && b` in a script would have hidden whether `b` passes whenever `a` fails.

### 2.11 Harness: feedback in the loop

1. **Make the hooks call the check's own scripts.** The pre-commit hook runs the same `check:eslint`, `check:ruff`, `test:types` and `check:ty` scripts as the full check, and a test says so. A hook with its own copy of the commands drifts from the check the first time either changes.
2. **Format what's staged, not the file on disk.** Formatting a file and restaging it whole commits lines the person never staged. Format the staged copy and the working copy separately, and test it with a partly staged file. Some hook runners also set unstaged changes aside while they run, but the script shouldn't depend on that.
3. **A hook that sends failures back needs a way out.** The end-of-turn hook blocks once, then lets the agent stop when it's already carrying on because of the hook. Without that, an agent that can't fix a failure loops until it runs out of time or money.
4. **Skip the checks when nothing changed.** A fingerprint of the working folder (commit, tracked changes, untracked files), saved after each pass, lets a turn that only answered a question end in a tenth of a second instead of 17. Slow hooks get switched off.
5. **Send the agent what failed, not everything.** The full quick check prints hundreds of lines of passing tests. The last lines of each failing step, plus the summary, is what it needs to fix the problem.
6. **Show where a secret is, never what it is.** The staged secret scan runs redacted and verbose: the file, line and rule are shown, the key isn't. A test with a made-up key proved both.
7. **A guard against reading a file has to understand the shell, and should lean towards blocking.** Reads and writes hide in redirections, `bash -c`, `$( )`, globs and inline code. Allow only a short list of programs that look at names, and treat any other program given the file as a read or a write. It also blocks harmless commands that only mention the file, such as a heredoc about it, so write those scripts to a file first.
8. **Check which layer blocked a command.** A permission rule, the session's own safety check and a hook can each refuse a call. Read the message: only one that names the hook is the hook. Test the hook on its own as well, by piping sample input to it.
9. **Hooks can load without a restart.** In this session the new agent hooks took effect as soon as the shared settings file changed. Test them live straight away, but don't assume it: say what couldn't be tested live.
10. **Read the feedback the way the agent will.** The first live run of the end-of-turn hook worked, but stderr lines from the check landed after the summary, because the two streams were captured apart. Running the check with `2>&1` kept everything in order. Unit tests with made-up output can't show this; one real failure can.

**CI (step 4b):**

11. **CI should install from the lock files, and fail when they're stale.** `npm install` and `uv sync` quietly bring a lock file up to date, so CI built on them passes with a lock that doesn't match. Use `npm ci` and `uv sync --locked` in CI, inside the same install script the person uses, so there's one install path. Check it by putting a `package.json` and a `pyproject.toml` out of step on purpose and seeing both refused.
12. **When a script reads an environment variable, its tests must set it.** The install tests expected `npm install`, and in CI they would have seen `npm ci`. Passing the environment in as an option, and an empty one in the tests, keeps them the same on every machine. Run the tests with `CI=true` too.
13. **Rehearse CI in a clean copy first.** Copy the tracked and new files into an empty folder, make it a repo, and run the check with `CI=true`. It catches files never added to git, a first install that fails, and lock drift, all without a 15-minute round trip to GitHub.
14. **Pin the checksum in the workflow, not just the version.** A checksums file downloaded from the same release only proves the download wasn't damaged. If the release were changed, both would change together. Writing the SHA-256 into the workflow means a changed release fails the run.
15. **Test the workflow's settings, since you can't run it locally.** A test that reads the workflow and checks the pinned SHAs, the read-only token, the absence of secrets and the step order stops a later edit from quietly dropping one. Skip comment lines when you look for commands, or a comment that mentions `npm ci` looks like a step.
16. **Check that a report exists before uploading it.** The Playwright config had only the `list` reporter, so "upload the Playwright report on failure" would have uploaded nothing. Add the HTML reporter in CI and upload `test-results/` too, which holds the traces and screenshots.

**Security scans in CI (step 4c):**

17. **Put each check at the earliest point where it's fast, works offline, and gives the same answer for the same code.** Formatting, lint, types and secret scans pass that test, so they go in hooks. A dependency scan needs the internet and changes its answer overnight, and SAST takes minutes, so they go in CI.
18. **Scan dependencies on a schedule as well as on each push.** Most new vulnerabilities turn up in packages that are already installed, on a day when nobody changes anything. Check which branch the schedule uses: GitHub runs it only from the default branch, so it does nothing until the workflow is merged there.
19. **Keep scans whose results change by themselves in their own workflow.** Then a vulnerability published today doesn't look like broken code.
20. **Lock the scanning tools too.** A command that fetches the newest scanner each time runs unreviewed code in CI. Make it a locked dev dependency.
21. **Prove a scan can fail.** A scan that passes may not be scanning anything. List the packages it covers, then give it a package with a known vulnerability and see it refused. Listing that package in a lock file is enough, with no need to install it.
22. **Test the tests that guard a setting.** Weaken the file on purpose, one setting at a time, and check that a test fails each time.

### 2.12 Harness: security test

1. **Test every security check, not just the secret scan.** Plant one flaw for each kind of check, and write down which layer should catch it before you run anything. A table of expected against actual shows both the gaps and the overlaps.
2. **Include flaws you expect to get through.** The file path flaw passed all twelve checks, and only SAST found it. That's the evidence for having SAST at all.
3. **Mind the order when checks stop early.** The secret scan runs first and stops the run, so a planted key hides every later result. Push the other flaws first and the key last, and let each run finish.
4. **Use a throwaway branch, and keep the notes somewhere else.** Whatever is committed on the branch goes when it's deleted. Read any findings tied to the branch before deleting it.
5. **A planted secret affects every branch.** The history scan reads them all, so delete the test branch in every place before pushing anything else. Use random characters that open nothing: a public push can't be fully taken back.
6. **A report-only scan needs someone to read it.** Its run stays green whatever it finds. Agree who looks and when, or make it fail the run.
7. **Read a scanner's findings before dismissing them.** Two findings about a file race looked academic, and turned out to mean the commit hook could overwrite an edit saved at the wrong moment. Write a test that shows the problem first; if you can't, it may be a false alarm.
8. **Turn a report-only scan into a blocking one as soon as its list is empty.** Then anything it finds is new, and the person who just pushed knows why.
9. **A gate must fail when it can't read its input.** No file, an unknown format or a missing rule all count as failures. Otherwise a broken gate looks the same as clean code.
10. **Think about who can read the log.** A public repo's CI log is public, while its security findings aren't. Name the kind of problem in the log, and leave the file and line where only the owner sees them.
11. **Check a finished gap against the whole rule, not just the gap's own words.** Closing "the MCP server isn't pinned" turned up two more unpinned tools under the same rule.
12. **A guard on file names must ignore upper and lower case.** On a Mac or Windows, `.ENV` opens `.env`. And look at how a pattern reads in ordinary code before blocking it: `.key` is a key file's ending, and also a very common property name.

### 2.13 Harness: harness discipline

1. **When parked recommendations are reviewed, fold the accepted ones into the standing file, and record the turn-downs with their reasons.**
   - What happened: the harness work ended with five improvement recommendations parked as a numbered list (HR-6.1 to HR-6.5), proposals nothing applied. When the improvement step was written, the four accepted ones went into the process file itself, where they now run at every round, and the fifth was turned down by the owner with the reason recorded in the review record.
   - Do this: a recommendations list is a to-do everyone must remember to revisit; a standing file is read every time. Review the list when the step that will apply it is created, put each accepted one where it will actually run, and write down each rejection and why, so nobody re-proposes it.

2. **A standing process file must work on any project, unchanged.**
   - What happened: the first draft of the improvement step told the agent to read the branch's own narrative document, and to propose lessons for a lessons file. The owner turned both down: the narrative is for understanding, and a lessons file is optional.
   - Do this: state the principle in the file itself rather than citing another document, and never give a numbered step a file the next project may not have. A step that dangles, or that gets silently skipped where its file is missing, is worse than one that isn't there.

3. **A repeated mistake gets a check where a tool can catch it, and a rule only where nothing can.**
   - A check catches it every time; a rule has to be remembered.
   - Do this: put the check at the earliest layer that catches it — the turn's checks, a hook, or CI — and put a slow check, or one that needs the internet, in CI rather than a hook, or it gets switched off. Where no tool can catch it, one line in the instructions file beats a paragraph, and the file that edits the instructions is the place to keep them short. The person keeps the rules that are theirs: suggest changes to the standards file, don't make them, and never loosen a rule without asking.

4. **Keep a change log with each round's numbers, or "remove anything out of date" has nothing to check against.**
   - The log records why each rule and check exists, so a stale one can be removed with confidence instead of defended on instinct.
   - The numbers — how long the checks take, how long CI runs, how many review findings, how many hook and CI failures — say whether the harness is getting better or only bigger.

5. **Run a new process step once, lightly, before trusting it with a real change.**
   - What happened: every control in the harness was proved before it was trusted — planted flaws for the hooks and the scans, a planted path traversal for the SAST gate — and the improvement step's first run was on the harness change itself, whose record was already written down. The first real feature's Deploy is not its first execution.
   - Do this: a step that has never run is an untested step. Give it a dry run where the cost of a mistake is low, and where the record to feed it already exists.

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
| Vite 8 | It refuses to start a second dev server for the same project, so tests that start their own server fail while you're running the app. | Start both with `--bypass-lock`. Separate ports keep them apart. |
| Vite's dev proxy | When the backend is down, `/api` calls get a 502 with a plain-text body. | Treat a 5xx without JSON as "server isn't running", as well as a failed connection. |
| React Router `setSearchParams` | Two calls in the same event each start from the same URL, so the second undoes the first. | Make one call that changes every parameter at once. |
| React Hook Form with `<select>` | A starting value set before the options load is lost. | Render the form only after the option lists have loaded. |
| TanStack Query | Refreshing every query after a delete asks again for the deleted record, and the 404 shows as a console error. | Skip the deleted record's own queries when refreshing. |
| TanStack Query focus refetch | It listens for `visibilitychange` on `window`, not `document`. | In tests, dispatch the event on `window` to simulate returning to the tab. |
| dnd-kit keyboard sensor | It starts listening one frame after the first key, so keys sent too quickly are lost. Enter starts a drag by default. | In tests, wait for each step's announcement before the next key. Set Space as the only start key so Enter can still open the item. |
| dnd-kit `DragOverlay` | Rendering the sortable item inside the overlay registers its id twice. | Split the card into a plain body and a sortable wrapper, and use the plain body in the overlay. |
| Radix Tooltip with `asChild` | Wrapping a React Router `NavLink`, whose `className` is a function, loses the link's class. | Put the link inside a plain wrapper element and use that as the trigger. |
| Starlette's test client | It asks for `httpx2` in place of `httpx`. | Add `httpx2` as the dev dependency. |
| FastAPI | Newer versions keep included routers as their own objects, so `app.routes` no longer lists their paths. | Check the mounted routes through `app.openapi()["paths"]`. |
| Icon libraries | An icon can be redrawn between versions under the same name. Lucide's Kanban became three bare lines. | Compare icons with the mockup after installing, and draw your own where the shape matters. |
| Playwright `setContent` | The page is `about:blank`, so it can't load `file://` images. | Write the HTML to a file next to the images and open it with `goto`. |
| Starlette `TrustedHostMiddleware` | The test client sends `Host: testserver`, so every test call is refused once the host check is on. | Give the test client `base_url="http://localhost"`, which also tests the real host name. |
| Host-name wildcards | The backend's middleware (Starlette) writes subdomains as `*.example.com`, Vite as `.example.com`, and Vite's form also matches the bare domain. | Read the setting with one set of rules on each side, translating `*.` to `.` for Vite, and refuse a bare `*`. |
| FastAPI unexpected errors | The default 500 answer is plain text, outside the API's error format. | Add an exception handler for `Exception` that answers in the error format and logs the details. |
| Starlette error handler for `Exception` | It runs in the outermost layer, outside CORS, so a 500 has no CORS headers, and the error is re-raised and logged twice. | Catch route errors in a middleware added before CORS, and log once there. |
| uvicorn behind a proxy | It reads `X-Forwarded-Proto` only from `127.0.0.1` (`forwarded_allow_ips`). | Run the proxy on the same machine, or set `FORWARDED_ALLOW_IPS` to the proxy's address only. Make the proxy send the header (Caddy does, nginx needs `proxy_set_header`). |
| macOS shell | There's no `timeout` command, so a script using it fails with exit code 127. | Start the process in the background and stop it by its process id. |
| SQLite integers | A Python int above 2**63 - 1 can't be stored, and the insert raises, giving a 500. | Give number fields an upper limit in validation. |
| Python's sockets in a test | Python's `bind` doesn't reuse a port still in TIME_WAIT from a server just stopped, but Node's does. | Hold ports in tests with the same runtime as the code under test. |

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

**Security**
- [ ] The servers answer only to their own host names, from one setting.
- [ ] Changes are refused unless their `Origin` is exactly the app's own address (scheme, host and port) or a named CORS origin, and CORS is off unless one is needed.
- [ ] Security settings are checked at start-up, and values that would switch a check off are refused.
- [ ] Errors never send stack traces or internal details to the page.
- [ ] Every number input has an upper limit that fits its database column.
- [ ] Written steps for publishing under a real domain name, saying what sign-in is still needed.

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
- [ ] A step that improves the harness after each change, run at Deploy before the merge, with a change log.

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
13. If another website were open in the same browser, what could it read or change in our app?
14. Do the figures on each screen agree with each other in every state, including after a record leaves an end state?
15. Have the fixes from the last review been reviewed with the same passes?
16. Which mistakes on this change happened before, and what now stops the third time: a check, a rule, or nothing yet?
