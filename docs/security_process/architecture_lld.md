# 5b. Architecture low-level design (LLD)

The low-level design says how each part of the system works inside. It covers the modules, the API contracts, the data model, the key flows and the settings, in enough detail that a developer or an AI coding agent can build or change a part without guessing.

## At a glance

| | |
|---|---|
| **Main stage** | Late Design, once the HLD is approved and the threat model has named its controls |
| **Also used in** | Build (updated in the same change as the code); Maintain |
| **Owner** | [To be filled by the organization: role, usually the tech lead, with each component's developers] |
| **Approver** | [To be filled by the organization: role] |
| **Deliverable** | `docs/security/architecture_lld.md`. A large system can have one file per component, plus an index. |
| **Referenced from** | architecture_hld.md, the plan (for each task), security_architecture_lld.md and the project's AGENTS.md |
| **Separate from** | The security architecture LLD (5d), which holds the exact security control settings. This document links to those controls by SC- ID. |

## Standards it draws on

- The C4 model at level 3 (components), and level 4 only where it helps.
- OpenAPI, or the project's API schema format, for the API contracts.
- The company's design document standard: [To be filled by the organization: reference].

## How to write it

1. Write one section per container from the HLD.
2. Generate what you can from the code or the schema, such as the OpenAPI document or the database schema, and link to it. Hand-written copies drift.
3. Describe the key flows as sequence diagrams, including the error paths.
4. Mark each place where a security control applies with its SC- ID from the security LLD.
5. Keep it current: a change that alters an API, a table, a flow or a setting updates the LLD in the same commit.

## Template

~~~~markdown
# Architecture low-level design: [Project: name]

| Version | Date | Owner | Approved by | Status |
|---|---|---|---|---|
| [Version] | [Date] | [Owner] | [To be filled by the organization] | Draft / Approved |

HLD: architecture_hld.md (version [n]). Security LLD: security_architecture_lld.md.

## 1. Code layout
| Folder or package | Responsibility | Depends on |
|---|---|---|
| | | |

## 2. Components (C4 level 3), one subsection per container

### 2.1 [Container name]
```mermaid
flowchart LR
  routes[Routes] --> rules[Business rules] --> store[Data access]
```
| Component | Responsibility | Key functions or classes | Security controls (SC-) |
|---|---|---|---|

## 3. API contracts
Source of truth: [Project: link to the OpenAPI file or schema module]

| Method and path | Purpose | Request | Response | Errors | Permission | Controls (SC-) |
|---|---|---|---|---|---|---|
| | | | | 400, 403, 404, 409, 500 | | |

Error response format: [Project: for example {"message": "...", "details": {...}}]

## 4. Data model
| Table or collection | Column | Type | Constraints | Classification | Notes |
|---|---|---|---|---|---|

- Indexes: [list]
- Migrations: [how they're written, run and rolled back]
- Retention and deletion: [To be filled by the organization: retention periods]

## 5. Key flows
### 5.1 [Flow name]
```mermaid
sequenceDiagram
  participant U as User
  participant A as API
  participant D as Database
  U->>A: request
  A->>A: validate (SC-..)
  A->>D: query
  D-->>A: rows
  A-->>U: response
```
Error paths: [what happens on invalid input, missing record, conflict, unexpected error].

## 6. Business rules and validation
| Rule | Where enforced | Message to the user | Test |
|---|---|---|---|

## 7. Configuration
| Setting | Environment variable | Default | Allowed values | Checked at start-up? |
|---|---|---|---|---|

## 8. Error handling
[Where errors are caught, what the user sees, what is logged, and transaction rollback.]

## 9. Logging
[Which LOG- events each component writes; see logging_requirements.md.]

## 10. Dependencies
| Package | Version policy | Why it's needed | Licence |
|---|---|---|---|

## 11. Testing approach
| Level | Tool | What it covers | Command |
|---|---|---|---|

## 12. Build and run
| Item | Value |
|---|---|
| Ports | |
| Start command | |
| Required environment variables | (names only, never values) |

## 13. Change log
| Version | Date | Change | By |
|---|---|---|---|
~~~~

## Done when

- [ ] Every HLD container has a section.
- [ ] Every API endpoint and table is described, or linked to a generated source.
- [ ] The key flows, including their error paths, have sequence diagrams.
- [ ] The places where security controls apply are marked with SC- IDs.
- [ ] It's approved, and the plan's tasks link to the relevant sections.

## Keeping it current

The LLD changes with the code. A review should reject a change that alters an API, a table, a flow or a setting without updating the LLD. Check that it matches the release at the release gate.
