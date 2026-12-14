# 5a. Architecture high-level design (HLD)

The high-level design says what the parts of the system are, what each one does, how they connect, and where they run. Anyone joining the project should be able to read it in fifteen minutes and understand the system's shape.

## At a glance

| | |
|---|---|
| **Main stage** | Design, after the architecture principles are agreed |
| **Also used in** | Design (the threat model is built from it); Maintain (updated with structural changes) |
| **Owner** | [To be filled by the organization: role, usually the tech lead or architect] |
| **Approver** | [To be filled by the organization: role, for example the architecture review board] |
| **Deliverable** | `docs/security/architecture_hld.md` (or `docs/architecture/` if the company keeps design documents there) |
| **Referenced from** | The spec, the plan, architecture_lld.md, security_architecture_hld.md, threat_model.md and the project's AGENTS.md |
| **Separate from** | The security architecture HLD (5c), which covers trust boundaries and controls. This document links to it and doesn't repeat it. |

## Standards it draws on

- arc42, for the section layout. The template below is a shortened version.
- The C4 model, for diagrams: level 1 is the system context and level 2 the containers.
- ISO/IEC/IEEE 42010, for architecture descriptions.
- The company's architecture document standard: [To be filled by the organization: reference].

## How to write it

1. Write it after the requirements (1) and the principles (3, 4) are agreed.
2. Draw the diagrams as code (Mermaid, PlantUML or Structurizr), so they're versioned and reviewed with the text.
3. Stay at the level of containers: apps, services, databases and queues. Module and class detail goes in the LLD.
4. Link to the spec for the features. Don't repeat them.
5. Hand it to the threat model (6) as soon as the context and container views are drafted.
6. Get it approved, then version it. Change it through the same review as code.

## Template

~~~~markdown
# Architecture high-level design: [Project: name]

| Version | Date | Owner | Approved by | Status |
|---|---|---|---|---|
| [Version] | [Date] | [Owner] | [To be filled by the organization] | Draft / Approved |

## 1. Purpose and scope
[What this system is for, and what is out of scope.]

## 2. Requirements summary
- Functional: see [Project: link to spec].
- Security and compliance: see security_requirements.md (ASVS level [Project]).
- Quality goals, the top three to five, in order:
| Goal | Target | Why |
|---|---|---|
| [for example availability] | [To be filled by the organization or Project: for example 99.5% in business hours] | |

## 3. Constraints
| Constraint | Source |
|---|---|
| [Technology, hosting, budget, regulation, deadline] | [Project / To be filled by the organization] |

## 4. Principles applied
Architecture principles: architecture_principles.md. Security principles: security_architecture_principles.md.
[Note any principle this design bends, with its ADR.]

## 5. Context view (C4 level 1)
```mermaid
flowchart LR
  user[User] --> system[[Project: system]]
  system --> ext[External system]
```
| Actor or system | Role | Interface |
|---|---|---|
| | | |

## 6. Container view (C4 level 2)
```mermaid
flowchart LR
  browser[Web front end] --> api[API service]
  api --> db[(Database)]
```
| Container | Responsibility | Technology | Owner |
|---|---|---|---|
| | | | |

## 7. Data overview
| Main entity | Stored in | Classification | Owner (single source of truth) |
|---|---|---|---|
| | | [To be filled by the organization: classification] | |

## 8. Integrations
| External system | Direction | Protocol | Data exchanged | Failure handling |
|---|---|---|---|---|

## 9. Deployment view
| Environment | Where it runs | How it's deployed | Who can reach it |
|---|---|---|---|
| Development | | | |
| Test | | | |
| Production | [To be filled by the organization: approved hosting] | | |

[Diagram of the production deployment: hosts, network zones, load balancer or proxy.]

## 10. Cross-cutting concerns
| Concern | Approach | Details in |
|---|---|---|
| Configuration | | architecture_lld.md |
| Error handling | | architecture_lld.md |
| Logging and monitoring | | logging_requirements.md |
| Security | | security_architecture_hld.md |
| Backup and recovery | [To be filled by the organization: backup policy] | |
| Performance and scaling | | |

## 11. Key decisions
| ADR | Decision | Status |
|---|---|---|

## 12. Risks and open questions
| Item | Impact | Owner | Due |
|---|---|---|---|

## 13. Change log
| Version | Date | Change | By |
|---|---|---|---|
~~~~

## Done when

- [ ] The context, container and deployment views are drawn and match what will be built.
- [ ] Each container has a responsibility, a technology and an owner.
- [ ] The quality goals have measurable targets.
- [ ] The threat model has been built from this version.
- [ ] It's approved and linked from the spec and the plan.

## Keeping it current

Update the HLD in the same change that adds, removes or re-connects a container, changes the hosting, or adds an integration. Re-run the threat model for that change.
