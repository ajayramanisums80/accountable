# Intent: the Accountable MVP

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## Proposed outcome

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. This first version, the MVP, is a complete sales CRM for one person, running on their own computer. Think of it as a private Salesforce that does the everyday CRM essentials really well. It should feel sharp, modern and professional, and be a pleasure to use.

### Five sections

- **Dashboard**, the landing page: how sales are going at a glance. Deals won and revenue won month by month over the last 12 months (this month and the 11 before it), the open pipeline and its expected revenue (each deal's value times its probability of close), a sales funnel showing how much value reaches each stage, recent activity, and the follow-ups that are coming up or overdue. The funnel is cumulative: a deal counts at its current stage and every stage before it, a won deal counts at every stage, and a lost deal counts up to the stage it was lost from. The follow-ups list shows every overdue follow-up and those due in the next 7 days; each can be marked done right there, or opened to see its contact or deal. It should be visually stunning, with at least a line chart, a bar chart and a visual of the pipeline. Which figures each one shows, and how, is the designer's call.
- **Organizations**: the companies we do business with. The table has a last activity column: the date of the most recent activity on any of its contacts or deals. Open one to see its contacts, its deals, its open pipeline and revenue won, and one timeline of every activity on its contacts and deals.
- **Contacts**: the people we deal with, including leads and customers, with a filter by status. The table has a last activity column: the date of the most recent activity in their timeline. Open one to see their organization and a timeline of everything that has happened with them.
- **Deals**: the potential sales, with each one's stage, value and close date, with a filter by stage and a switch between open deals (shown first), closed deals and all deals. Open one to see its details and its timeline. A deal still open after its expected close date stands out, in the table and on its pipeline card.
- **Pipeline**: the deals as cards on a board, one column per stage, Won and Lost included. Drag a card to another column to change the deal's stage, or within a column to change its place; a card can be dropped anywhere in a column, and it stays where it was dropped. A new deal can be added straight into a column, at that stage. The board shows the total value and expected revenue of the deals still open, each column shows its own, and the figures change as soon as a card moves.

Last activity counts both logged activities and the app's own entries, uses when each one happened (not its follow-up date), is empty when there are none, and can be sorted like any other column, so the customers nobody has been in touch with for a while are easy to find.

Every table has a search box, columns you can sort by clicking their headings, a way to add a new record, and edit and delete on each row. That's how we add a new deal, a new lead or a new customer. Deleting asks first, and says what will happen to the records linked to the one being deleted:

- Deleting an organization keeps its contacts and deals, which no longer belong to any organization.
- Deleting a contact deletes their activities and clears them as main contact on their deals.
- Deleting a deal deletes its activities, including its stage-change entries.
- An activity linked to both a contact and a deal stays as long as one of them is still there.

A contact or deal left without its organization or contact this way is flagged as needing one, and the missing field must be filled in the next time it's edited and saved.

When a contact moves to another organization while they're the main contact on open deals with the old one, saving warns which deals those are. If confirmed, they're cleared from those deals, which are flagged as needing a contact in the same way. Won and lost deals keep them as main contact, as a record of who it was. Changing a deal's organization means picking a main contact at the new one.

From any contact or deal you can log an activity (a note, call or email) and give it a follow-up date. A follow-up shows on the dashboard as a task until it's marked done. Logged activities can be edited and deleted too. When a deal moves to another stage, including Won or Lost, an entry such as "Moved from Proposal to Negotiation" appears in its timeline and in the dashboard's recent activity by itself. Entries made by the app itself, for a change of stage or a contact becoming a customer, look different from logged activities and can't be edited or deleted, so the history stays true. They go only when their deal or contact is deleted.

### Four kinds of record

- **Organization**: a company we do business with. Name, website, industry and notes. An organization has many contacts and many deals.
- **Contact**: a person we deal with. Name, email, phone, job title, the organization they belong to, and a status (lead, qualified or customer). A lead is a contact with the lead status, so there's no separate list of leads.
- **Deal**: a potential sale. Name, the organization and the main contact it is with (who must work at that organization while the deal is open), its stage (New, Qualified, Proposal, Negotiation, Won or Lost), its value in whole US dollars (zero or more), its probability of close, and its expected or actual close date. Each stage has a usual probability of close: New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100% and Lost 0%. A deal takes its new stage's probability when it moves; a probability set by hand is kept until the stage changes. Moving a deal to Won or Lost sets its close date to today; moving it out again keeps that date until someone edits it. Winning a deal makes its main contact a customer, if they aren't already, and that change appears on the contact's timeline; a contact's status is never lowered by itself. These rules apply however the stage changes: on the board, in the edit form or when a deal is added. In the edit form, a probability or close date typed in the same save wins over the automatic one.
- **Activity**: something that happened, or needs to happen, with a contact or deal. Type (note, call or email), the contact or deal it relates to, a description and when it happened, and optionally a follow-up date and whether it's done. An activity logged on a deal is linked to the deal and to its main contact, and appears in both timelines. One logged on a contact is linked to that contact only.

### Required fields

A record can't be saved without these; anything else is optional. Emails and websites are checked for a sensible format when given.

- **Organization**: name.
- **Contact**: name, email and organization. Status starts as lead. No two contacts share an email, ignoring upper and lower case; trying to save a duplicate is refused with a message naming the existing contact, which can be opened from there.
- **Deal**: name, value, organization, main contact and close date. Stage starts as New, or as the column it was added in on the pipeline.
- **Activity**: type and description. When it happened starts as now.

### Sample data

Accountable comes with realistic sample data, so every screen looks alive the first time it starts: about 15 organizations, 40 contacts, 40 deals and 100 activities. That means organizations across several industries, contacts at every status, deals at every stage (including deals won and lost over the past months, deals expected to close in the months ahead and a few running late), and activities with some follow-ups due soon and some overdue. Its dates are set relative to the day the data is created or reset, so a fresh start always looks current; after that they stay as they are. Its closed deals come with their stage-change history, so the funnel knows the stage each lost deal was lost from.

### Look and feel

The look follows Accountable's brand guidelines, which take priority over any general design guidance. The MVP is light mode, designed for a laptop or desktop screen. Dates and amounts use US formats, such as Dec 14, 2026 and $12,500, with amounts rounded to the dollar.

## Affected users and systems

- One salesperson, using Accountable on their own computer every day. The rest of the sales team joins later.
- No other systems are involved yet.

## Constraints

- The technology in `docs/TECH_STACK.md`.
- It runs locally with one documented command that works on Mac, Linux and Windows, and needs no internet connection to use. The prerequisites (Node.js, uv and Google Chrome) are installed once beforehand, and `docs/STATUS.md` lists them with where to get them. The start command installs anything else it needs.
- It's built and tested in Google Chrome, and should also work in current Edge, Firefox and Safari.
- Every change is kept: it's still there after a browser refresh, and every time the app starts it shows every change made before.
- One documented command resets the data to the sample data, to start again from scratch.
- Not in the MVP: sign-in, user accounts or several users; a dark mode or a layout for phones; AI features; email, calendar or phone integrations; currencies other than US dollars; reports beyond the dashboard; tags or custom fields; changing the pipeline stages; importing or exporting data.

## Success criteria

1. Once the listed prerequisites are installed, someone non-technical can start Accountable with the one documented command, open it in a browser and land on the dashboard, with sample data on every screen.
2. Organizations, contacts (leads, qualified contacts and customers) and deals can each be added, found by searching, sorted, edited and deleted from their tables, and every change is still there after a refresh and after a restart. A record missing a required field can't be saved, and nor can a contact whose email is already in use. Deleting asks first, and the linked records end up as described above. The reset command brings back the sample data.
3. Contacts can be filtered by status, and deals by stage and by open or closed. Each record's page shows the records it's linked to, and an organization's page shows its totals and one timeline across its contacts and deals. A deal's main contact can only be someone at the deal's organization.
4. Dragging a deal to another column on the pipeline changes its stage and its probability of close to that stage's usual one, and the deals list shows both. Dropping it on Won or Lost also sets its close date to today, and dropping it on Won makes its main contact a customer. A card dropped anywhere in a column, including higher or lower in its own column, stays there after a refresh. The board's and the columns' totals and expected revenue change as soon as the card moves. A deal added in a column starts at that stage, and late deals stand out. Changing the stage in a deal's edit form has the same effects as dragging it.
5. An activity or follow-up logged on a contact or deal appears in its timeline, newest first (one logged on a deal also appears on its main contact's timeline), and so does an entry for each change of stage, which can't be edited or deleted. Follow-ups that are overdue or due in the next 7 days show on the dashboard until they're marked done, and they can be marked done from there.
6. The dashboard's figures match the data, including the cumulative funnel, and they reflect a deal marked won or a new follow-up.
7. Every screen is sharp, modern and professional, and follows the brand. The dashboard is visually stunning, with a line chart, a bar chart and a visual of the pipeline.
8. Before it's called done, it has been used end to end in a real browser, the way a salesperson would: every section and every action above, each screen checked by eye, with no errors in the browser's console. The coding agent does this first in Chrome, with screenshots, and reports what it found. Then the owner goes through it, and it's done only when they sign it off. Passing tests is necessary, but it isn't enough.
9. Starting from the dashboard, a salesperson can answer each of the problem's five questions within two clicks: which companies we deal with, who our contacts are, what's in the pipeline, what happened last with a given customer, and what needs doing next. The last activity column on the Contacts and Organizations tables shows the right date, and changes as soon as an activity is logged.

## Open questions

- Sign-in, several people sharing the same data, and a record of who did what are for a later intent.
- Making Accountable available to people beyond the computer it runs on is for later too.
