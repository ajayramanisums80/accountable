The project has not yet started building.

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
