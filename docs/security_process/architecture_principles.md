# 3. Architecture design and principles

This is the short list of rules the system's structure must follow. The principles guide the high-level and low-level designs, and the architecture decision records (ADRs) explain any choice that bends them.

## At a glance

| | |
|---|---|
| **Main stage** | Design, before the high-level design is written |
| **Also used in** | Build (to judge changes); Maintain (reviewed with major changes) |
| **Owner** | [To be filled by the organization: role, usually the tech lead or architect] |
| **Approver** | [To be filled by the organization: role, for example the architecture review board] |
| **Deliverables** | `docs/security/architecture_principles.md`, and the ADRs in `docs/adr/` (or wherever the project keeps them) |
| **Referenced from** | architecture_hld.md, architecture_lld.md and the project's AGENTS.md |

## Standards it draws on

| Source | What to take from it |
|---|---|
| ISO/IEC 27001:2022 Annex A 8.27 | Principles for engineering secure systems, written down and applied |
| ISO/IEC/IEEE 42010 | What an architecture description should contain |
| C4 model | Diagrams at four levels: context, containers, components and code |
| arc42 | A section layout for architecture documents |
| The Twelve-Factor App | Config in the environment, stateless processes and similar habits |
| TOGAF principle format | Each principle written as name, statement, rationale and implications |
| Company enterprise architecture principles | [To be filled by the organization: reference] |
| Company approved technology list | [To be filled by the organization: reference] |

## How to do it

1. **Start from the company principles** ([To be filled by the organization]), then add the starter principles below that apply.
2. **Write each principle** as an ID (AP-01 onward), a name, a statement, the reason for it, and what it means for the team. Add how compliance is checked.
3. **Keep the list short.** Ten to fifteen principles is plenty. A principle that never changes a decision can go.
4. **Record an ADR** for each big decision, and for any case where the design bends a principle.
5. **Get it approved** before the high-level design is finalised.

## Starter principles

| ID | Name | Statement |
|---|---|---|
| AP-01 | Keep it simple | Use the fewest moving parts that meet the requirements. Add a component only for a stated need. |
| AP-02 | Clear layers | Keep the interface, API, business rules and data access separate. Dependencies point towards the business rules. |
| AP-03 | One source of truth | Each piece of data has one owner and one place where it's stored. |
| AP-04 | Contract-first interfaces | APIs are defined by a schema, validated on both sides, and versioned when they change. |
| AP-05 | Configuration outside code | Settings come from the environment, differ per environment, and are checked at start-up. |
| AP-06 | Stateless where possible | Services keep no user state in memory between requests, so they can restart or scale safely. |
| AP-07 | Design for failure | Every outside call has a timeout and limited retries. Failure in one part degrades the system gracefully. |
| AP-08 | Observable by default | Every component produces structured logs, health checks and the metrics needed to run it. |
| AP-09 | Automate everything repeatable | Build, test, scan and deploy are scripted and reproducible. |
| AP-10 | Proven components | Prefer mature, maintained and approved technology. Record why each major dependency was chosen. |
| AP-11 | Testable | Each component can be tested on its own, and the whole system can be tested end to end without touching production. |
| AP-12 | Data has a lifecycle | Backup, retention, migration and deletion are designed in from the start. |
| AP-13 | Secure by design | Security principles (security_architecture_principles.md) apply to every design decision. |
| AP-14 | Decisions are written down | Big choices are recorded as ADRs with their context, options and consequences. |

## Template

~~~~markdown
# Architecture principles: [Project: name]

| Version | Date | Owner | Approved by |
|---|---|---|---|
| [Version] | [Date] | [Owner] | [To be filled by the organization] |

Company enterprise architecture principles: [To be filled by the organization: reference]
Approved technology list: [To be filled by the organization: reference]

## Principles

### AP-01 [Name]
- **Statement:** [one sentence]
- **Rationale:** [why this matters for this project]
- **Implications:** [what the team must do or avoid]
- **How checked:** [review, test or tool]

### AP-02 ...

## Deviations
| Principle | Where | Why | ADR | Approved by |
|---|---|---|---|---|

## Decision log (ADR index)
| ADR | Title | Status (proposed, accepted, superseded) | Date |
|---|---|---|---|
| ADR-001 | [Project] | | |

## Change log
| Version | Date | Change | By |
|---|---|---|---|
~~~~

### ADR template (one file per decision)

~~~~markdown
# ADR-[number]: [Title]

- Status: proposed / accepted / superseded by ADR-[n]
- Date: [Date]
- Deciders: [names or roles]

## Context
[The problem and the forces at play.]

## Options considered
1. [Option] - pros, cons
2. [Option] - pros, cons

## Decision
[What was chosen.]

## Consequences
[What becomes easier, what becomes harder, any security impact, follow-up work.]

## Links
[Principles (AP-, SAP-), requirements (SR-), threats (T-).]
~~~~

## Done when

- [ ] The company principles are referenced or recorded as missing, with an owner.
- [ ] Each principle has a statement, rationale, implications and a way to check it.
- [ ] An ADR exists for each major technology and structure choice.
- [ ] The principles are approved, and the high-level design refers to them.

## Keeping it current

Review the principles when the system's structure changes in a big way, when the company principles change, or when an ADR keeps bending the same principle.
