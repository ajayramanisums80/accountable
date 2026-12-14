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
