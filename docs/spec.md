# Spec: Accountable

This spec describes Accountable as it stands today: the problem it solves, what it does, the rules it follows, and how it's built and looks. It's the authority on behaviour and look. Code that it doesn't describe shouldn't be there.

Each change updates this spec at its Design stage, so that once the change is merged the spec describes the product with that change in it. The reasons for a change, and how it was built, are in that change's own folder, `docs/changes/<branch name>/`. The look follows the brand skill (`.claude/skills/brand/SKILL.md`), which takes priority over general design guidance.

## Overview

### The problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance:
- which companies we deal with;
- who our contacts are;
- what's in the sales pipeline;
- what happened last with a customer;
- what needs doing next.

Accountable answers each of these five questions within two clicks of its dashboard (1.4).

### The product

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. Today it's a complete sales CRM for one person, running on their own computer. It does the everyday CRM essentials well, and it should feel sharp, modern and professional.

- **Who uses it:** one salesperson, every day, on their own computer. The rest of the sales team joins later.
- **Other systems:** none yet.
- **Technology:** as in `docs/TECH_STACK.md`.
- **Where it runs:** locally, started with one documented command that works on Mac, Linux and Windows. It needs no internet connection to use, after the first start.
- **Data:** every change is kept. It's still there after a browser refresh and after a restart. One command resets the data to the sample data.

### Key decisions

These decisions shape the rest of the spec. Other sections refer to them by number.

1. **Stage colours.** The brand gives five colours in order for things side by side (Sea Green, Marigold, Coral, then Cerulean and Raspberry). The pipeline has six stages, and Raspberry is also the alert colour. So:
   - the four open stages take the brand order: New Sea Green, Qualified Marigold, Proposal Coral, Negotiation Cerulean;
   - Won takes Midnight, as the finished result, and Lost takes a muted slate grey;
   - Raspberry is kept for things that need attention: late deals, overdue follow-ups and delete.
2. **Darker Cerulean and Raspberry for text.** The brand pairs both with white text, but the contrast is 3.96:1 for Cerulean and 3.62:1 for Raspberry. Normal-sized text needs at least 4.5:1. So:
   - buttons and text use darker shades: Cerulean `#0C6E8F` (5.77:1) and Raspberry `#BE1E47` (6.06:1);
   - the brand colours themselves are used for chart marks, dots and large shapes.
3. **Fonts served by the app.** The brand's fonts come from Google Fonts, but the app works offline. The three fonts are installed as npm packages (Fontsource), so the app serves them itself.
4. **Reopening a closed deal whose contact has moved.** A won or lost deal keeps its main contact after they move to another organization. Dragging that deal back to an open stage would break the rule that the main contact works at the deal's organization while the deal is open. So the move is allowed, the main contact is cleared, the deal is flagged as needing a contact, and a short message says so.
5. **A contact's history moves with them.** An organization's timeline and last activity come from its contacts and deals as they are now. When a contact moves, the old organization keeps every activity on its own deals. It no longer shows the contact's activities that aren't linked to one of its deals. This needs no extra history.
6. **No activities in the future.** When an activity happened can't be later than now. A future date would put that date in the last activity column and push the record to the top of a sort. Follow-ups cover things that still need doing.
7. **Starting it needs a terminal.** Someone non-technical has to open a terminal in the project folder to type `npm run dev`. `docs/STATUS.md` says how to do that on Mac, Windows and Linux in two or three steps. The command opens the browser by itself, and it says the first start takes a few minutes while it installs everything.
8. **A deal added straight into Lost.** It has no stage it was lost from, so the funnel counts it as lost from New.

## 1. Requirements

### 1.1 Scope

Accountable has:
- five sections: Dashboard, Organizations, Contacts, Deals and Pipeline;
- four kinds of record;
- sample data, and a command to reset to it;
- one start command.

It all runs locally for one person, in light mode, on laptop and desktop screens.

Browsers: built and tested in Google Chrome. It should also work in current Edge, Firefox and Safari, so the code only uses standard web features that all four support. The automated tests run in Chrome only.

Not in the product yet:
- sign-in, several users, and a record of who did what;
- access from anywhere other than the computer it runs on;
- dark mode, and a phone layout;
- AI features;
- email, calendar or phone integrations;
- currencies other than US dollars;
- reports beyond the dashboard;
- tags and custom fields;
- changing the stages;
- import and export.

### 1.2 Records

All four kinds of record have an id and keep when they were created and last updated.

**Organization**

| Field | Rules |
|---|---|
| Name | Required |
| Website | Optional. A sensible web address, such as `acme.com` or `https://acme.com`. Shown as a link that opens in a new tab. |
| Industry | Optional free text, suggested from the industries already in use |
| Notes | Optional, several lines |

**Contact**

| Field | Rules |
|---|---|
| Name | Required |
| Email | Required. A sensible email address. Unique, ignoring upper and lower case. |
| Phone | Optional free text |
| Job title | Optional |
| Organization | Required when saved. Can be empty only after its organization was deleted. |
| Status | Lead, Qualified or Customer. Starts as Lead. |

**Deal**

| Field | Rules |
|---|---|
| Name | Required |
| Organization | Required when saved. Can be empty only after its organization was deleted. |
| Main contact | Required when saved, and must be a contact at the deal's organization while the deal is open. Can be empty only after a delete or a move. |
| Stage | New, Qualified, Proposal, Negotiation, Won or Lost. Starts as New, or as the column it was added in. |
| Value | Required. A whole number of US dollars, from zero up to $1,000,000,000,000. |
| Probability of close | A whole percentage from 0 to 100. Starts as its stage's usual probability. |
| Close date | Required. The expected close date while open, the actual one once won or lost. |
| Position | Its place in its pipeline column. Not shown as a field. |

**Activity**

| Field | Rules |
|---|---|
| Type | Note, Call or Email. The app's own entries are Stage change or Became a customer. |
| Description | Required |
| When it happened | Date and time. Starts as now and can't be later than now. |
| Follow-up date | Optional date |
| Done | Whether the follow-up is done. Only shown when there is a follow-up date. |
| Contact, Deal | What it's linked to: at least one of the two. Set when it's logged; editing the activity can't change it. |

### 1.3 Rules

**Stages.** The usual probabilities are New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100% and Lost 0%. These rules apply whenever a deal gets a stage: by dragging it to another column, by changing the stage in the edit form, or when it's added, whether from a pipeline column or the "New deal" form. Dragging within the same column only changes its place, so none of them run.

1. Its probability becomes the stage's usual one. A probability set by hand is kept until the stage next changes.
2. Getting Won or Lost sets its close date to today. Moving out of Won or Lost keeps the close date until someone edits it.
3. Getting Won makes its main contact a Customer, if they aren't one already, and adds a "Became a customer" entry to the contact's timeline, naming the deal. A contact's status is never lowered by the app.
4. When an existing deal moves to another stage, a "Moved from Proposal to Negotiation" entry is added to its timeline, dated now. It also shows in the dashboard's recent activity and the organization's timeline. Adding a deal doesn't log a move.
5. In a form, as soon as a stage is picked, the probability and close date fields fill in with what steps 1 and 2 would set, so you can see what will be saved. A probability or close date you type after that, in the same save, wins. This is how a deal added in the Won or Lost column gets today as its close date even though close date is a required field.
6. Moving a won or lost deal back to an open stage when its main contact no longer works at its organization clears the main contact and flags the deal (key decision 4).

These rules run in one place, the backend, so the board, the form and the sample data all behave the same.

**Open, closed and late.** A deal is open in New to Negotiation, and closed in Won or Lost. An open deal is late when its close date is before today. "Today" is the date on the computer running Accountable.

**Expected revenue.** Value times probability of close, summed over open deals and rounded to the dollar.

**Activities.**
- An activity logged on a contact is linked to that contact.
- One logged on a deal is linked to the deal and to its main contact at the time, if it has one, and shows on both timelines. Changing the deal's main contact later doesn't move past activities.
- One logged on an organization's page is about one of its contacts or deals, picked in the form's "About" field, and is linked exactly as if it had been logged on that contact or deal.
- Logged activities can be edited and deleted. The app's own entries can't. They are linked to one record only: stage changes to the deal, "Became a customer" to the contact.
- Timelines show the newest first, by when it happened.

**Follow-ups.** A logged activity with a follow-up date that isn't done. It's overdue when the date is before today, and due soon from today to 7 days ahead. The dashboard shows every overdue one and every one due soon. Marking one done takes it off the dashboard. It stays in its timeline, marked done, and can be marked not done again from there.

**Last activity.** The latest "when it happened" among:
- for a contact, every activity in their timeline;
- for an organization, every activity on its current contacts or its deals (key decision 5).

The app's own entries count. It's empty when there are none. When the column is sorted, empty values go last in both directions.

**Deleting.** Delete always asks first, in a dialog that says what will happen, with counts:

- **Organization:** its contacts and deals are kept, with no organization, and flagged.
- **Contact:** their activities are deleted, except ones also linked to a deal, which stay on the deal. They're cleared as main contact on their deals, which are flagged.
- **Deal:** its activities are deleted, including its stage changes, except ones also linked to a contact, which stay on the contact.
- **Activity:** deleted. Only logged activities can be deleted.

**Flagged records.** A contact with no organization shows "Needs organization". A deal with no organization or main contact shows "Needs organization" or "Needs contact". The badge shows in the table and on the record's page. The form won't save until the field is filled in. Everything else, such as dragging a flagged deal on the board, still works.

**A contact moving organization.** If the contact is the main contact on open deals at the old organization, saving shows a dialog listing those deals. Confirming clears them from those deals, which are flagged. Cancelling keeps the form open with nothing saved. Won and lost deals keep them.

**A deal changing organization.** The main contact field is cleared and has to be picked again from the contacts at the new organization. The form only offers contacts at the chosen organization.

**Duplicate email.** Saving a contact whose email is already in use, in any mix of upper and lower case, is refused with "Jane Doe already uses this email." and a link to open Jane Doe.

### 1.4 Screens

A narrow sidebar on the left (an icon rail, see 2.6) links to the five sections, with Dashboard first. Each section shows the same way every time, so every one of the problem's five questions is answered within two clicks from the dashboard:

| Question | Where |
|---|---|
| Which companies we deal with | Organizations (1 click) |
| Who our contacts are | Contacts (1 click) |
| What's in the pipeline | Pipeline (1 click), or the dashboard itself |
| What happened last with a customer | Contacts or Organizations, last activity column (1 click), or the record's timeline (2 clicks) |
| What needs doing next | The dashboard's follow-ups (0 clicks) |

The URL names the page and record, so refresh and the browser's back button work. Filters, the open/closed switch, search and sort are kept in the URL too.

**Tables (Organizations, Contacts, Deals).** Each has:
- a page title and a "New organization", "New contact" or "New deal" button;
- a search box that matches any text column as you type;
- column headings that sort on click, then sort the other way on a second click;
- a row count;
- edit and delete on each row.

Clicking a row opens the record. The tables show every row with no paging, which is fine for one person's data. When a search or filter finds nothing, the table says so and offers to clear it.

| Table | Columns | Filter | Default sort |
|---|---|---|---|
| Organizations | Name, Industry, Website, Contacts, Open deals, Open pipeline, Last activity | none | Name |
| Contacts | Name, Organization, Job title, Email, Phone, Status, Last activity | Status: all, Lead, Qualified, Customer | Name |
| Deals | Name, Organization, Main contact, Stage, Value, Probability, Expected, Close date | Stage, and Open (default), Closed or All | Close date, soonest first |

On the Deals table a late deal shows its close date in Raspberry with a "Late" badge.

**Record pages.** A header with the name, key facts and Edit and Delete buttons. Below it there are two columns. The left one has details and linked records. The right one has the timeline, with "Log activity" at the top.

- **Organization:** details, and four figures: number of contacts, number of open deals, open pipeline value and revenue won. Then its contacts and its deals, each row opening the record, with buttons to add a contact or deal already set to this organization. Its timeline combines every activity on its contacts and deals, each entry saying which contact or deal it's about.
- **Contact:** details, status badge, their organization (a link), and the deals they're main contact on. Their timeline.
- **Deal:** details, stage badge, probability, expected revenue, close date (with "Late" if late), its organization and main contact (links). Its timeline.

**Timeline entries.**
- A logged activity shows its type icon, description, when it happened and, if it has one, its follow-up date with a done checkbox. It has edit and delete.
- The app's own entries are a single quieter line with a small stage or status icon and no actions, so they look different.
- On an organization's timeline, each entry also names its contact or deal.

**Log activity.** An inline form at the top of a timeline with these fields:
- on an organization's page only, About: one of its contacts or deals, required;
- type, as three buttons: Note, Call, Email;
- description;
- when it happened, which starts as now;
- an optional follow-up date.

**Forms.** Adding and editing open in a dialog over the page. Required fields are marked. Errors show under the field when saving fails, in plain words such as "Enter an email address". The deal form's main contact list shows only contacts at the chosen organization. Saving closes the dialog and shows a short message such as "Deal saved". The value field shows a `$` in front and accepts whole dollars typed with or without commas, such as `12500` or `12,500`.

**Empty and error states.** Every table, timeline, list and chart says something plain when it has nothing to show, such as "No activity yet" or "No deals won in the last 12 months". If the backend can't be reached, a message across the page says "Accountable's server isn't running. Start it with npm run dev, then refresh." and nothing pretends to have saved.

**Pipeline.** One column per stage, left to right: New, Qualified, Proposal, Negotiation, Won, Lost.
- A summary strip above the board shows the total value, expected revenue and count of the open deals, with a thin open pipeline bar beside them in the stage colours.
- Each column header is filled with its stage colour and shows the stage, its count, its total value and, for open stages, its expected revenue.
- A card shows, from top to bottom:
  - the organization in small capitals;
  - the deal's name;
  - its value, large;
  - a thin bar showing its probability of close, in its stage colour;
  - its main contact (initials and first name) and close date.
  
  A late card has a "Late 9 days" badge beside the value, and its close date is in Raspberry. A flagged card has a flag badge.
- Drag a card to another column, or to a new place in its own column, and it stays exactly where it's dropped. Every figure updates straight away.
- Clicking a card opens the deal.
- Each column has an "Add deal" button that opens the deal form with that stage.
- New deals, and deals whose stage changes in the edit form, go to the top of their column.
- Cards can also be moved with the keyboard.
- Won and Lost keep every closed deal, so they grow over time. That's fine for one person's data; a time limit on those columns can be a later change.

**Dashboard.**
The layout, top to bottom, follows the chosen mockup (2.6):

- **Page header:** "Dashboard", with today's date beside it, such as "Monday, Dec 14, 2026", and a "New deal" button.
- **Midnight panel**, the full width of the page:
  - **Figures, on the left:**
    - open pipeline, large, with its count of open deals;
    - expected revenue;
    - revenue won this month, with last month beside it;
    - follow-ups overdue, as a count in light Raspberry when it's above zero.
  - **Line chart, on the right:** revenue won by month over the last 12 months (this month and the 11 before it, by close date), with the 12-month total.
- **Open pipeline by stage:** a full-width band split into the four open stages in their stage colours. Each part is sized by its value, and under it are the stage's name, count and value. It shows what's sitting in each stage today, where the funnel shows how far deals got. Clicking it opens the board.
- **Three panels side by side:**
  - the funnel;
  - the bar chart;
  - the follow-ups.
- **Recent activity**, the full width of the page, in two columns.

What the panels show:

- **Bar chart:** deals won and deals lost by month over the same 12 months, side by side. Under it are the totals won and lost and the win rate. The win rate is deals won divided by deals won and lost, closed in those 12 months.
- **Funnel:** for each open stage and Won, the value that reached it, with the count and the share of the stage before's value that carried on to it. Cumulative: an open deal counts at its stage and every stage before it, a won deal at every stage, and a lost deal up to the stage it was lost from. A deal lost from Won counts up to Negotiation, so a lost deal never counts as won and the funnel's Won matches the won and lost chart.
- **Follow-ups:** overdue first, oldest first, then due soon, soonest first. Each shows its description, its contact or deal, and its date. A checkbox marks it done, and clicking it opens its contact or deal. When there are none it says "Nothing due in the next 7 days". It has two groups, headed with a count: overdue rows sit on a pale Raspberry tint, and the next 7 days sit on white.
- **Recent activity:** the 10 latest entries of any kind, newest first, each opening its record. The app's own entries are in muted italic, to tell them apart from logged activities.

The figures and charts link through: a funnel stage opens the Deals table filtered to that stage, and the open pipeline figure and the open pipeline bar open the board.

### 1.5 Formats and wording

- Dates: `Dec 14, 2026`. Times: `3:45 PM`. In timelines, dates within the last week read as "Today", "Yesterday" or the weekday.
- Money: `$12,500`, always with the dollar sign, rounded to the dollar. Chart axes may shorten to `$12.5k`.
- Percentages: `25%`.
- Labels are short and plain, with no exclamation marks: "New deal", "Log activity", "Mark done", "Delete contact".

### 1.6 Sample data

Created when the database is new, and by `npm run seed`, which replaces all data. All dates are relative to the day it's run.

- About 15 organizations across at least six industries, each with a website.
- About 40 contacts at those organizations, at every status.
- About 40 deals at every stage. They include:
  - deals won and lost spread over the past 12 months, so every chart has shape;
  - open deals closing over the next few months;
  - three or four late deals.
- Each closed or advanced deal has stage-change entries from its history. Each lost deal's history ends with the move to Lost from a real stage.
- About 100 activities across notes, calls and emails, with several follow-ups overdue, several due in the next 7 days, and some done.
- The sample data follows every rule in 1.3, as if it had been entered through the app:
  - every contact belongs to an organization;
  - every deal has an organization, and its main contact works there;
  - the main contact of every won deal is a Customer, with a "Became a customer" entry dated when the deal was won;
  - probabilities match each deal's stage, and closed deals' close dates match their move to Won or Lost;
  - no activity happens later than now, and no record starts flagged.
- The seed uses a fixed random seed, so it's the same every time apart from the dates.

### 1.7 Running it

- `npm run dev` does the whole start:
  - it installs the npm and Python dependencies (`npm install`, `uv sync`), but only on the first start or when `package-lock.json` or `uv.lock` has changed since the last install. The first start needs the internet; later starts work offline. In CI, the same install uses `npm ci` and `uv sync --locked`, so it fails when a lock file is out of step;
  - it creates and seeds the database if there isn't one;
  - it starts the backend and frontend and opens the browser at the dashboard.
  
  It works on Mac, Linux and Windows. If a port is in use, it says which one and stops.
- `npm run seed` resets the data to the sample data. It works whether or not the app is running. If it is, the page shows the new data when you next return to the browser tab or refresh.
- `npm test` runs every test.
- `npm run check` runs every check on the code (formatting, lint, complexity, types, a secret scan) and then every test, and `npm run check:quick` does the same without the end-to-end tests. `npm run format` fixes the formatting, and `npm run audit` scans the dependencies for known vulnerabilities. `docs/STANDARDS.md` says what they enforce.
- Every change is saved to the database at once, so it's there after a refresh and after a restart.
- `docs/STATUS.md` lists the prerequisites (Node.js 24 or later, uv, Google Chrome) with where to get them, and how to open a terminal in the project folder (key decision 7).

## 2. Design

### 2.1 Architecture

- **Backend:** FastAPI on `127.0.0.1:8000`, run by uvicorn, in `backend/`. It owns every rule in 1.3 and every figure on the dashboard and board, so they can't drift between screens.
- **Frontend:** React and TypeScript with Vite on `localhost:5173`, in `frontend/`. Vite passes `/api` through to the backend.
- **Database:** a SQLite file at `data/accountable.db`, which git ignores, accessed through SQLAlchemy Core. Foreign keys are switched on. The path can be changed with `ACCOUNTABLE_DB`, which the tests use to get a database of their own.
- **Host names and other sites:** the backend and Vite answer only to `localhost` and `127.0.0.1`, plus any names in `ACCOUNTABLE_ALLOWED_HOSTS`. Other sites may call the API from a browser only when listed in `ACCOUNTABLE_CORS_ORIGINS`, which is empty by default (`docs/security_fix.md`).
- **Today:** the backend reads today's date and the current time through one small clock function. Tests replace it to fix "today".

Libraries, all popular and well-supported:

| Need | Library |
|---|---|
| Routing | React Router |
| Fetching and caching, with updates shown before the server answers | TanStack Query |
| Tables: sorting, search | TanStack Table |
| Charts | Recharts |
| Drag and drop, with keyboard support | dnd-kit |
| Forms and validation | React Hook Form with Zod |
| Dialogs, menus, checkboxes | Radix UI primitives |
| Icons | Lucide |
| Fonts, served locally | Fontsource (Instrument Sans, Instrument Serif, JetBrains Mono) |
| Dates and money | The browser's built-in `Intl` formatters, set to `en-US` |
| Running both servers | concurrently |
| Backend validation | Pydantic, with email-validator |

### 2.2 Database

| Table | Columns |
|---|---|
| `organizations` | `id`, `name`, `website`, `industry`, `notes`, `created_at`, `updated_at` |
| `contacts` | `id`, `name`, `email`, `email_lower` (unique), `phone`, `job_title`, `organization_id` (null on delete), `status`, `created_at`, `updated_at` |
| `deals` | `id`, `name`, `organization_id` (null on delete), `main_contact_id` (null on delete), `stage`, `value`, `probability`, `close_date`, `position`, `created_at`, `updated_at` |
| `activities` | `id`, `kind` (`note`, `call`, `email`, `stage_change`, `became_customer`), `description`, `occurred_at`, `follow_up_date`, `done`, `contact_id`, `deal_id`, `from_stage`, `to_stage`, `created_at`, `updated_at` |

- A check makes sure an activity has a contact, a deal or both.
- The delete rules in 1.3 run in the backend, in one transaction per delete:
  - activities linked only to the deleted record are deleted;
  - activities also linked to the other record keep that link, and the deleted side is set to null.
- Flags aren't stored. A record is flagged when its organization or main contact is empty.
- `position` orders cards within a stage. A move renumbers the cards in the columns it touches, in one transaction.
- The stage a lost deal was lost from is the `from_stage` of its latest move to Lost. If there's none, it's New (key decision 8). If it's Won, the funnel counts it up to Negotiation.
- Dates are stored as ISO strings, close and follow-up dates as dates only, and times in local time.
- Nothing SQLite-only: no SQLite-specific functions, column types or SQL, so moving to Supabase's Postgres later only changes the connection.

### 2.3 API

All JSON, under `/api`. Money is whole dollars. Lists return everything, and the frontend searches and sorts.

| Method and path | What it does |
|---|---|
| `GET /api/organizations` | List, with contact count, open deal count, open pipeline and last activity |
| `POST /api/organizations` | Add |
| `GET /api/organizations/{id}` | One, with totals, contacts and deals |
| `PUT /api/organizations/{id}` | Edit |
| `DELETE /api/organizations/{id}` | Delete |
| `GET /api/organizations/{id}/timeline` | Combined timeline |
| `GET /api/contacts?status=` | List, with organization name and last activity |
| `POST /api/contacts`, `GET`/`PUT`/`DELETE /api/contacts/{id}` | Add, one, edit, delete |
| `GET /api/contacts/{id}/timeline` | Timeline |
| `GET /api/deals?stage=&state=open\|closed\|all` | List, with expected revenue and late |
| `POST /api/deals`, `GET`/`PUT`/`DELETE /api/deals/{id}` | Add, one, edit, delete |
| `POST /api/deals/{id}/move` | `{stage, index}`: change stage and place on the board |
| `GET /api/deals/{id}/timeline` | Timeline |
| `GET /api/{kind}/{id}/delete-impact` | What a delete would do, for the confirm dialog |
| `POST /api/activities` | Log, on a contact or deal |
| `PUT`/`DELETE /api/activities/{id}` | Edit, delete. Refused for the app's own entries. |
| `PATCH /api/activities/{id}/done` | `{done}`: mark a follow-up done or not done |
| `GET /api/pipeline` | Columns in order, with cards and totals |
| `GET /api/dashboard` | Every dashboard figure, chart series, follow-up and recent entry |

Errors:
- A missing or badly formatted field gets 422, with a message for each field.
- A duplicate email gets 409, with the existing contact's id and name.
- Changing a contact's organization while they're main contact on open deals gets 409, listing those deals. The form then sends the save again with `confirm_move: true`.
- Editing or deleting the app's own entries gets 403.
- An error the app didn't expect gets 500, with a plain message in the same format, so the page shows it rather than saying the server isn't running.
- A change sent from another website's page gets 403, and a request under a host name the app isn't served under gets 400. `docs/security_fix.md` explains both, and how to allow a real domain name.

### 2.4 Code structure

The code is organised by feature, not by technical layer. Each feature keeps its own models, rules, routes, pages and forms together, so adding a feature later means adding files rather than growing shared ones. There are no extra layers: no service or repository classes, no base classes and no generic create, edit and delete helpers.

**Backend**

```
backend/
  main.py            app start-up, the error format, the host and origin checks, mounts each feature's routes
  config.py          settings from the environment
  clock.py           today() and now(), the only reader of the system time
  db.py              the engine, connection settings, and every table
  validation.py      shared field rules and the errors features raise
  organizations.py   its request and response models, rules and routes
  contacts.py
  deals/             also the stage rules and the board; a folder since it passed about 400 lines
  activities.py      also timelines, follow-ups and last activity
  dashboard.py       read-only dashboard figures
  seed.py            the sample data builder, also run by npm run seed
  sample_data.py     the fixed lists of names and wording the seed uses
  testing.py         the reset route, only present in test mode
  tests/             one test file per feature, plus the seed and the database
```

Two rules keep the features independent and avoid circular imports:
- A feature reads other features' data through the tables in `db.py`, not by importing the other feature's module.
- The one exception is `activities.py`, which owns the timeline. Any feature may call it to write the app's own entries or to read last activity. `activities.py` itself imports no other feature.

All tables live in `db.py`, so the whole data model is in one place, ready for a migration tool when the app moves to Postgres. When a feature file grows past about 400 lines, it becomes a folder of the same name, and not before.

**Frontend**

```
frontend/src/
  main.tsx, App.tsx    providers and routes
  styles/              design tokens as CSS variables, global styles
  lib/                 api.ts (fetch and error handling), formatting, money input, sorting, stages
  components/          only what several features share: layout and icon rail, data table,
                       dialogs, badges, toasts, empty states
  features/
    organizations/     table and record pages, form, api.ts (types and queries)
    contacts/          table and record pages, form, move dialog, api.ts
    deals/             table and record pages, form and its stage logic, api.ts
    activities/        timeline, log activity form, api.ts
    pipeline/          board page, column, card, board figures, api.ts
    dashboard/         dashboard page and its panels and charts, api.ts
```

`components/` holds only generic UI that isn't about one kind of record. A feature may use another feature's pieces directly. For example, the organization page uses the contact form, the deal form and the timeline from their own folders. Tests sit next to the files they test.

**Adding a feature later**, such as quotes, means:
- a new `backend/quotes.py`;
- a new `frontend/src/features/quotes/` folder;
- its tables in `db.py`;
- one line each in `main.py` and `App.tsx`;
- an icon rail item.

**Behaviour on the board and after changes**

On the board, a drop updates the cards and figures straight away from the client's copy, then saves, then refreshes from the server's answer. If the save fails, the card goes back and a message says why. After any change the related queries are refreshed, so last activity, dashboard figures and timelines are current as soon as the change is saved. Data is also fetched again when you return to the browser tab, which is how a reset with `npm run seed` shows up.

### 2.5 Visual design

The brand skill comes first. These are its rules worked into tokens.

**Surfaces.** The page background is `#F0F4F5`, with white panels and cards. Panels are rounded (12px; 8px for inputs, buttons and cards on the board) with no outline. Panels sit flat on the background. A card being dragged gets a soft shadow. There are no borders on one edge of anything and no line across the top of the page. Rows in tables are divided by a 1px `#E3EAEC` line. Gradients aren't used, except at most one soft fill under the dashboard's line chart. The one dark surface in light mode is the dashboard's Midnight panel (2.6).

**Sidebar.** An 88px icon rail in Midnight `#073B4C`. At the top is a Sea Green rounded square with a Midnight "A". Below it, each section has an icon with a short label under it in Sea Mist `#CDD8DB`: Dashboard, Orgs, Contacts, Deals, Pipeline. "Orgs" is short for Organizations, which shows in full as a tooltip and as the page title. The current section is a rounded Sea Green block with Midnight icon and label.

**Type.**
- Instrument Sans for headings and text: page titles 28px semibold, section headings 18px semibold, body 14px, small labels 12px.
- JetBrains Mono for money, counts, percentages and dates in tables, figures and cards, with tabular figures so columns line up.
- Instrument Serif, in italic, only for the date beside the dashboard's title, such as "Monday, Dec 14, 2026".

**Colours.**

| Role | Fill | Text on it | Text colour on light backgrounds |
|---|---|---|---|
| Primary (Sea Green) | `#06D6A0` | Midnight | `#05775A` |
| Secondary (Marigold) | `#FFC145` | Midnight | `#8A5A00` |
| Tertiary (Coral) | `#F78C6B` | Midnight | `#A4471F` |
| Information (Cerulean) | `#118AB2` | white only at 18px bold or larger; otherwise use `#0C6E8F` | `#0C6E8F` |
| Alert (Raspberry) | `#EF476F` | white only at 18px bold or larger; otherwise use `#BE1E47` | `#BE1E47` |
| Ink | Midnight `#073B4C` for text | | |
| Muted text | `#56737D` (5.07:1 on white, 4.58:1 on the background) | | |

**Stage colours** (key decision 1): New Sea Green, Qualified Marigold, Proposal Coral, Negotiation Cerulean, Won Midnight, Lost slate `#9AABB1`. They're used everywhere a stage appears: the stage badges, the board's column markers, the funnel, the open pipeline bar and the bar chart's won and lost bars. Contact statuses use pale tints with Midnight text: Lead Cerulean, Qualified Marigold, Customer Sea Green.

**Components.**
- **Buttons:** primary is Sea Green with Midnight text. Secondary is `#E3EAEC` with Midnight text. Destructive is `#BE1E47` with white text. All are 36px tall.
- **Badges:** pill shaped, a tint of the colour with Midnight text, 12px. "Late" and "Overdue" use Raspberry. "Needs organization" and "Needs contact" use Marigold.
- **Focus:** a 2px `#0C6E8F` ring outside the element, on everything you can tab to.
- **Dialogs:** a white panel, rounded, over a Midnight backdrop at 40% opacity.
- **Messages after saving:** small, bottom right, and gone after a few seconds.
- **Spacing:** steps of 4px. The pages have generous room: 32px around the content and 24px between panels.

**Dashboard charts.** Follow the dataviz skill for marks, axes and tooltips.
- The line chart sits on the Midnight panel and draws revenue won in Sea Green, 3px, with dots on each month and a soft Sea Green fill underneath. Its axis labels and gridlines use Sea Mist at reduced opacity. Its tooltip is a white box with Midnight text.
- The bar chart draws won in Midnight and lost in slate, the same as the Won and Lost stages everywhere else. The line chart's Sea Green stands for no stage, since it is the only series.
- The open pipeline band uses the four open stage colours, with each stage's label under its part of the band, in Midnight and muted text on white.
- The funnel uses centred horizontal bars in the stage colours, narrowing down the stages. Each bar has its value inside it; on Negotiation's Cerulean the value sits in a small white pill. Above each bar are the stage and its count on the left, and the share of the stage before's value on the right.
- Axis labels are muted text. Gridlines are light and horizontal only. Tooltips show the month and the exact figure.

**Width.** The layout is designed for 1280 to 1920 pixels wide and still works at 1024. Wide tables scroll sideways inside their panel. The pipeline board scrolls sideways when its six columns don't fit.

### 2.6 Chosen design

Of the three mockups in `docs/mockups/`, the owner chose **2, Midnight hero** (`2-midnight-hero.html`, screenshots `2-midnight-hero-dashboard.png` and `2-midnight-hero-pipeline.png`). The reason: its dashboard and pipeline look much richer than the other two. The app follows this mockup's layout and styling, as this spec describes. Where the mockup and this spec differ, this spec wins.

**Dashboard.**
- **Midnight panel:**
  - Midnight `#073B4C`, 16px corners, the full width of the page, as the one dark surface on a light page.
  - Its figures are in white JetBrains Mono, with Sea Mist labels. Open pipeline is about 46px; the other figures are about 26px.
  - The overdue count is light Raspberry `#FF8FA9`, at 5.61:1 on Midnight.
  - The line chart fills the rest of the panel.
- **Open pipeline band:** 44px tall, with its parts 4px apart and rounded 8px. The stage labels sit under the band rather than on it, so no text sits on a stage colour.
- **Middle row:** funnel, won and lost bars, and follow-ups, in three white panels of equal height.
- **Recent activity:** two columns of entries across the full width.

**Pipeline.**
- **Summary strip:** a white panel with the three board figures and a thin open pipeline bar filling the rest of the row.
- **Column headers**, filled with the stage colour:
  - New, Qualified and Proposal have Midnight text.
  - Negotiation uses the darker Cerulean `#0C6E8F`, so its white text passes contrast (5.77:1).
  - Won is Midnight with white text.
  - Lost is slate with Midnight text (5.08:1).
  - The count sits in a pale pill on the right.
- **Column bodies** are pale blue-grey `#E4EBED`, with white cards that have 10px corners.
- **Closed columns:** cards in Won and Lost are slightly faded. Below the cards drawn, the column says how many more there are ("8 more"), and the column scrolls to show them.
- **Probability bar:** each card's thin bar is filled to its probability in its stage colour, in slate for Lost.

**Left out from the mockup.** The mockup shows a search box in the dashboard's header and on the board. Accountable has neither, since search is on each table. They can be added later.

### 2.7 Testing

`npm test` runs every suite, even when one fails, and fails if any one fails: a TypeScript type check, the start-script tests, and the three kinds of test below. The tests use their own database. The backend and frontend tests also fail when coverage falls under its floor, set in `pyproject.toml` and `frontend/vite.config.ts`. The floors only go up (`docs/STANDARDS.md` section 4).

- **Backend (pytest):**
  - every rule in 1.3: stage changes from the board, the form and on adding; adding a deal logging no move; dragging within a column changing nothing but its place; a probability or close date typed in the form winning; a contact becoming a customer; reopening a closed deal;
  - activities logged from an organization's page linked to the contact or deal picked, and an edit unable to change an activity's links;
  - delete results for each kind of record, and the contact-moving warning;
  - duplicate emails in any mix of case, and required fields;
  - last activity, follow-up windows, and the dashboard figures, including the cumulative funnel, against hand-worked data with a fixed today;
  - the sample data: its sizes, every stage and status present, lost deals with a stage they were lost from, and every rule in 1.3 holding for it (the list in 1.6).
- **Frontend (Vitest):** date and money formatting, reading a typed value such as `12,500`, the stage colours and probabilities, a form filling in probability and close date when a stage is picked, the board's figures worked out on the client, and the sorting of empty last activity values.
- **End to end (Playwright Test, installed Chrome, in `e2e/`):** tests for everything a browser can check, including:
  - add, search, sort, edit and delete on each table;
  - refresh and restart persistence;
  - the filters;
  - dragging to another column and within a column, then refreshing;
  - logging an activity and seeing it on both timelines and in last activity;
  - marking a follow-up done on the dashboard;
  - the five questions within two clicks.

  They fail on any error in the browser console. They start their own backend and frontend on ports of their own, never 8000 or 5173, with their own database, and never reuse a server that's already running. So `npm test` can run while you're using the app, and never touches your data.

Passing tests isn't enough on its own. After the tests pass, every change is used end to end in a real browser, the way a salesperson would, with screenshots, and the owner signs it off.
