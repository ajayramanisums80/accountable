# Intent: the Accountable MVP

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## Proposed outcome

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. This first version, the MVP, is a complete sales CRM for one person, running on their own computer. Think of it as a private Salesforce that does the everyday CRM essentials really well. It should feel sharp, modern and professional, and be a pleasure to use.

### Five sections

- **Dashboard**, the landing page: how sales are going at a glance. Deals won and revenue won month by month over the last 12 months, the open pipeline and its expected revenue (each deal's value times its probability of close), a sales funnel showing how much value reaches each stage, recent activity, and all open follow-ups (both upcoming and overdue), which can be marked done right from the dashboard. It should be visually stunning, with at least a line chart, a bar chart and a visual of the pipeline. Which figures each one shows, and how, is the designer's call.
- **Organizations**: the companies we do business with. Open one to see its contacts, its deals, and a combined timeline of activities rolled up from its contacts and deals (showing which contact or deal each entry belongs to).
- **Contacts**: the people we deal with, including leads and customers, with a filter by status. Open one to see their organization and a timeline of everything that has happened with them.
- **Deals**: the potential sales, with each one's stage, value and close date. Open one to see its details and its timeline. A deal still open after its expected close date stands out, in the table and on its pipeline card.
- **Pipeline**: the deals as cards on a board, one column per stage, including **Won** and **Lost** as full columns that fit side-by-side cleanly at 1280px+ (board-only horizontal scroll is acceptable only below 1280px). Drag a card to another column to change the deal's stage, or within a column to change its place; a card can be dropped anywhere in a column, and it stays where it was dropped. A new deal can be added straight into a column, at that stage; deals added from the Deals table appear at the top of their stage column. The board shows the total value and expected revenue of the deals still open, each column shows its own total value (and expected revenue for open stages), and the figures change as soon as a card moves.

Every table has a search box, columns you can sort by clicking their headings, a way to add a new record, and edit and delete on each row. That's how we add a new deal, a new lead or a new customer. Deleting asks first, and says what will happen to the records linked to the one being deleted: deleting an organization unlinks its contacts and deals (leaving them without an organization); deleting a contact deletes its activities and unlinks it from any deals (leaving them without a main contact); deleting a deal deletes its activities.

From any contact or deal (not directly on organizations) you can log an activity (a note, call or email) and give it a follow-up date. A follow-up shows on the dashboard as a task until it's marked done (either from the dashboard or from the contact/deal timeline); follow-ups strictly before today (using the local date) are overdue, while today and future dates are upcoming. Manually logged activities can be edited and deleted too. When a deal moves to another stage, including Won or Lost, a read-only entry such as "Moved from Proposal to Negotiation" appears in its timeline, in its organization's rolled-up timeline, and in the dashboard's recent activity by itself.

### Four kinds of record

- **Organization**: a company we do business with. Name (required and unique, case-insensitive after trimming; duplicates disallowed), website, industry and notes. An organization has many contacts and many deals.
- **Contact**: a person we deal with. Name (required), email (required and unique, case-insensitive after trimming; duplicates disallowed), phone, job title, the organization they belong to (required when creating or editing), and a status (lead, qualified or customer). A lead is a contact with the lead status, so there's no separate list of leads.
- **Deal**: a potential sale. Name (required), the organization and the main contact it is with (both required when creating or editing, with the main contact belonging to the selected organization), its stage (`New`, `Qualified`, `Proposal`, `Negotiation`, `Won` or `Lost`), its value in non-negative whole US dollars (`$0` or greater, formatted like `$12,500`), its probability of close, and its expected or actual close date (required when creating or editing; open deals with a close date strictly before today in local time count as overdue). Default close probabilities by stage are: `New` 10%, `Qualified` 25%, `Proposal` 50%, `Negotiation` 75%, `Won` 100%, and `Lost` 0%. A deal takes its new stage's default probability when it moves; a probability set by hand is kept until the stage changes. When a deal moves to `Won` or `Lost`, its close date automatically sets to today; moving a deal out of `Won` or `Lost` back to an open stage keeps its close date as-is for the user to adjust.
- **Activity**: something that happened, or needs to happen, with a contact or deal. Type (note, call or email), the contact or deal it relates to, a description and when it happened, and optionally a follow-up date and whether it's done.

### Sample data

Accountable comes with realistic generic B2B sample data, so every screen looks alive the first time it starts: organizations across several industries, contacts at every status, deals at every stage (including deals won and lost over the past 12 months, deals expected to close in the months ahead and a few running late), and activities with some follow-ups due soon and some overdue.

### Look and feel

The look follows Accountable's brand guidelines, which take priority over any general design guidance. The MVP is light mode, designed for laptop or desktop screens (1280px+ cleanly laid out without unintended horizontal page scroll). Every list, timeline, dashboard panel, and empty search or filter result shows a clear empty state with a helpful message and a direct action rather than a blank screen.

## Affected users and systems

- One B2B salesperson (selling products or services to other companies), using Accountable on their own computer every day. The rest of the sales team joins later.
- No other systems are involved yet.

## Constraints

- The technology in `docs/TECH_STACK.md`.
- Prerequisites already installed on the machine: Node.js (24+, 26 LTS), Python 3.12, and `uv`.
- With prerequisites installed, it runs locally with one documented command that works on Mac, Linux and Windows, and needs no internet connection to use.
- Brand fonts (`Instrument Sans`, `Instrument Serif`, `JetBrains Mono`) are bundled/self-hosted locally so there are zero external network requests.
- Money is shown in whole US dollars formatted like `$12,500`.
- Duplicate organization names and duplicate contact emails are disallowed (checked case-insensitively after trimming) with clear validation feedback.
- Supported browsers: current desktop Chrome, Safari and Edge.
- Every change is kept: it's still there after a browser refresh, and every time the app starts it shows every change made before.
- One documented command resets the data to the sample data, to start again from scratch.
- Not in the MVP: sign-in, user accounts or several users; a dark mode or a layout for phones; AI features; email, calendar or phone integrations; currencies other than US dollars; reports beyond the dashboard; tags or custom fields; changing the pipeline stages; importing or exporting data.

## Success criteria

1. With Node.js, Python 3.12 and `uv` installed, someone non-technical can start Accountable with the one documented command, open it in a current desktop browser (Chrome, Safari or Edge) and land on the dashboard, with generic B2B sample data on every screen and zero external network requests (including fonts).
2. Organizations, contacts (leads, qualified contacts and customers) and deals can each be added, found by searching, sorted, edited and deleted from their tables, with duplicate organization names and contact emails blocked and every change kept after a refresh and a restart. Deleting asks first and explains what happens to linked records (organizations unlink contacts and deals; contacts delete their activities and unlink from deals; deals delete their activities). The reset command brings back the sample data.
3. Contacts can be filtered by status, each record's page shows the records it's linked to, and an organization's page includes a rolled-up timeline of activities from its contacts and deals.
4. Dragging a deal to another column on the pipeline (including the full `Won` and `Lost` columns) changes its stage and its probability of close to that stage's default (`New` 10%, `Qualified` 25%, `Proposal` 50%, `Negotiation` 75%, `Won` 100%, `Lost` 0%), auto-sets its close date to today when moved to `Won` or `Lost`, and the deals list reflects the changes. A card dropped anywhere in a column, including higher or lower in its own column, stays there after a refresh. The board's and the columns' totals and expected revenue change as soon as the card moves. A deal added in a column starts at that stage, and late deals stand out.
5. An activity or follow-up logged on a contact or deal appears in its timeline (and its organization's rolled-up timeline), newest first, and so does an entry for each change of stage. All open follow-ups show on the dashboard as upcoming or overdue until marked done (from the dashboard or timeline).
6. The dashboard's figures (including the 12-month won deals and revenue view) match the data in `$12,500` whole-dollar format, and they reflect a deal marked won or a new follow-up.
7. Every screen is sharp, modern and professional, follows the brand at desktop widths (1280px+) with clear empty states when lists or filters are empty, and local interactions feel immediate. The dashboard is visually stunning, with a line chart, a bar chart and a visual of the pipeline.
8. Before it's called done, someone has used it end to end in a real browser, the way a salesperson would: every section and every action above, each screen checked by eye, with no errors in the browser's console. Passing tests is necessary, but it isn't enough.

## Open questions

- Sign-in, several people sharing the same data, and a record of who did what are for a later intent.
- Making Accountable available to people beyond the computer it runs on is for later too.
