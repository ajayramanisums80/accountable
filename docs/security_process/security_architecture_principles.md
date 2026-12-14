# 4. Security architecture design and principles

These are the security rules the system's structure must follow, together with the project's Zero Trust position. They sit beside the architecture principles (3) and shape the security HLD and LLD (5).

## At a glance

| | |
|---|---|
| **Main stage** | Design, alongside the architecture principles |
| **Also used in** | Build (to judge changes); Maintain (reviewed with major changes and the threat model) |
| **Owner** | [To be filled by the organization: role, usually a security architect or the security champion] |
| **Approver** | [To be filled by the organization: role, usually the security team] |
| **Deliverable** | `docs/security/security_architecture_principles.md` |
| **Referenced from** | security_architecture_hld.md, security_architecture_lld.md, threat_model.md and the project's AGENTS.md |

## Standards it draws on

| Source | What to take from it |
|---|---|
| NIST SP 800-207, Zero Trust Architecture | The tenets: no trust from network location alone; authenticate and authorise every request; least privilege; continuous monitoring |
| CISA Zero Trust Maturity Model (version 2) | Five pillars (identity, devices, networks, applications and workloads, data) and three cross-cutting capabilities (visibility and analytics, automation and orchestration, governance). Four stages: traditional, initial, advanced, optimal. |
| NIST SP 800-160 Vol. 1 | Systems security engineering principles |
| NIST SP 800-53 Rev. 5, SA-8 | Security and privacy engineering principles as a control |
| Saltzer and Schroeder design principles | Least privilege, fail-safe defaults, economy of mechanism, complete mediation, open design, separation of privilege, least common mechanism, psychological acceptability |
| OWASP Security by Design principles, OWASP ASVS architecture chapter | Application-level design rules |
| ISO/IEC 27001:2022 Annex A 8.27 | Secure system architecture and engineering principles |
| Company security architecture standards | [To be filled by the organization: reference] |

## How to do it

1. **Start from the company standards** ([To be filled by the organization]), then add the starter principles below that apply.
2. **Write each principle** as an ID (SAP-01 onward), a name, a statement, what it means for the design, and how it's checked.
3. **Record the Zero Trust position:** for each CISA pillar, the current stage and the target stage, with what is needed to get there.
4. **Check against the requirements.** Every SR- requirement should rely on at least one principle, and every principle should be reflected in the security HLD.
5. **Get it approved** before the security HLD is finalised.

## Starter principles

| ID | Name | Statement |
|---|---|---|
| SAP-01 | Least privilege | Every user, service, agent and process has only the access it needs, for only as long as it needs it. |
| SAP-02 | Deny by default, fail closed | Anything not explicitly allowed is refused. If a check fails or errors, the request is refused. |
| SAP-03 | Complete mediation | Every request is checked for identity and permission, with no cached or assumed trust. |
| SAP-04 | Never trust the network | Being inside the network grants nothing. Traffic between services is authenticated and encrypted. (Zero Trust) |
| SAP-05 | Verify explicitly | Decide access using identity, device state, location and behaviour, as the company's identity platform allows. (Zero Trust) |
| SAP-06 | Assume breach | Segment the system, limit the blast radius, and log enough to detect and investigate an attack. (Zero Trust) |
| SAP-07 | Defence in depth | No single control is the only barrier. For example: validate the input and also use parameterised queries. |
| SAP-08 | Small attack surface | Expose only the endpoints, ports and features needed. Remove the unused ones. |
| SAP-09 | Secure defaults | The out-of-the-box setting is the safe one. Unsafe settings are refused at start-up. |
| SAP-10 | Explicit trust boundaries | Every trust boundary is drawn in the design, and data is validated where it crosses one. |
| SAP-11 | Protect data by its class | Encryption, access and retention follow the data classification. |
| SAP-12 | Central secret management | Secrets live in one approved store, are never in code, and can be rotated without a release. |
| SAP-13 | Separation of environments and duties | Development, test and production are separate. No one person can change and approve the same production change alone. |
| SAP-14 | Open design | Security relies on keys and controls, never on hiding how the system works. |
| SAP-15 | Supply chain integrity | Builds are reproducible. Dependencies come from approved sources and are scanned. Releases are traceable to source. |
| SAP-16 | Privacy by design | Collect the least personal data needed, and design for retention, deletion and access requests. |
| SAP-17 | Visible and auditable | Security-relevant events are logged centrally, protected from tampering, and watched. |
| SAP-18 | Simple, usable security | Controls are easy to use the right way, so people don't work around them. |

## Template

~~~~markdown
# Security architecture principles: [Project: name]

| Version | Date | Owner | Approved by |
|---|---|---|---|
| [Version] | [Date] | [Owner] | [To be filled by the organization] |

Company security architecture standards: [To be filled by the organization: reference]

## 1. Principles

### SAP-01 [Name]
- **Statement:** [one sentence]
- **How it shows up in this design:** [concrete examples]
- **Requirements it supports:** [SR- IDs]
- **How checked:** [review, test, scan or pen test]

### SAP-02 ...

## 2. Zero Trust position (CISA Zero Trust Maturity Model)
Stages: Traditional, Initial, Advanced, Optimal.

| Pillar or capability | What it means here | Current stage | Target stage | Gap and plan |
|---|---|---|---|---|
| Identity | [Project: who signs in, how] | | | |
| Devices | [Project: managed or unmanaged devices] | | | |
| Networks | [Project: segmentation, ingress, TLS] | | | |
| Applications and workloads | [Project: per-request authorisation, workload identity] | | | |
| Data | [Project: classification, encryption, data loss prevention] | | | |
| Visibility and analytics | [Project: logs, monitoring, SIEM] | | | |
| Automation and orchestration | [Project: automated response, policy as code] | | | |
| Governance | [Project: policies, reviews] | | | |

Company target stage: [To be filled by the organization]

## 3. Deviations
| Principle | Where | Why | Compensating control | Approved by | Review date |
|---|---|---|---|---|---|

## 4. Change log
| Version | Date | Change | By |
|---|---|---|---|
~~~~

## Done when

- [ ] Each principle is kept, changed or marked "N/A" with a reason, and has a way to check it.
- [ ] The Zero Trust table is filled in, with a target stage set by the company.
- [ ] Every SR- requirement links to at least one principle.
- [ ] The principles are approved, and the security HLD refers to them.

## Keeping it current

Review the principles when any of these happens:
- the trust boundaries, hosting or identity setup change;
- the company raises its Zero Trust target;
- the threat model or a penetration test shows a principle is being bent.
