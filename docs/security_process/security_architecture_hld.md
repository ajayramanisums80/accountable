# 5c. Security architecture high-level design (HLD)

The security HLD shows where the trust boundaries are, and how identity, access, network, data, secrets and monitoring are protected across the whole system. It turns the security requirements (1) and principles (4) into a design, and it's the main input to the threat model (6).

## At a glance

| | |
|---|---|
| **Main stage** | Design, alongside the architecture HLD |
| **Also used in** | Design (the threat model is built from it); Test (the pen test scope); Maintain |
| **Owner** | [To be filled by the organization: role, usually a security architect or the security champion] |
| **Approver** | [To be filled by the organization: role, usually the security team] |
| **Deliverable** | `docs/security/security_architecture_hld.md` |
| **Referenced from** | The spec's Security section, architecture_hld.md, threat_model.md, penetration_testing.md and the project's AGENTS.md |
| **Separate from** | The architecture HLD (5a), which it builds on without repeating, and the security LLD (5d), which holds the exact settings. |

## Standards it draws on

- NIST SP 800-207 and the CISA Zero Trust Maturity Model: the design for each pillar.
- NIST SP 800-53 Rev. 5 control families, as a checklist of areas.
- ISO/IEC 27001:2022 Annex A: 5.15, 8.5, 8.12, 8.15, 8.16, 8.20 to 8.24, and 8.27.
- OWASP ASVS, the architecture and configuration chapters.
- The company's security architecture standards: [To be filled by the organization: reference].

## How to write it

1. Start from the architecture HLD's context, container and deployment views.
2. Draw the trust boundaries: every place where data moves between different levels of trust, such as the internet and the proxy, the proxy and the app, the app and the database, or the app and a third party.
3. For each area in the template, say what protects it and which principle (SAP-) and requirement (SR-) it serves.
4. Map each requirement to the control area that meets it (section 12).
5. Hand it to the threat model. Add the controls the threat model asks for, then get approval.

## Template

~~~~markdown
# Security architecture high-level design: [Project: name]

| Version | Date | Owner | Approved by | Status |
|---|---|---|---|---|
| [Version] | [Date] | [Owner] | [To be filled by the organization] | Draft / Approved |

Inputs: security_requirements.md (v[n]), security_architecture_principles.md (v[n]), architecture_hld.md (v[n]).

## 1. Scope and security goals
[What is protected, against whom, and the ASVS level.]

## 2. Trust boundaries
```mermaid
flowchart LR
  subgraph Internet
    user[User browser]
  end
  subgraph Edge[Edge - TLS, host check]
    proxy[Reverse proxy]
  end
  subgraph App[Application zone]
    api[API]
  end
  subgraph Data[Data zone]
    db[(Database)]
  end
  user --> proxy --> api --> db
```
| Boundary | Between | What crosses it | Checks at the boundary |
|---|---|---|---|

## 3. Data protection
| Data class | In transit | At rest | In logs | In backups | Retention |
|---|---|---|---|---|---|
| [To be filled by the organization: class] | | | Never / masked | | [To be filled by the organization] |

## 4. Identity and access
- Identity provider: [To be filled by the organization: IdP]
- User authentication: [method, MFA rules]
- Service and workload identity: [how services prove who they are]
- Authorisation model: [roles, ownership or attributes; where it's enforced]
- Privileged access: [how admins and operators get access, and how it's logged]

## 5. Network security
- Exposure: [what is reachable from where; listening interfaces]
- TLS: [where it terminates; minimum version from [To be filled by the organization: crypto policy]]
- Host name and origin allow-lists: [where they're enforced]
- Segmentation: [zones, firewall rules, egress limits]
- [To be filled by the organization: required network zones and controls, such as WAF and DDoS protection]

## 6. Application security controls (by layer)
| Layer | Controls |
|---|---|
| Edge or proxy | [TLS, host checks, rate limits, WAF] |
| Web front end | [CSP, no secrets in bundles] |
| API | [validation, authorisation, CSRF or Origin check, CORS, error handling] |
| Business rules | [server-side limits and state rules] |
| Data access | [parameterised queries, least-privilege database account] |

## 7. Secrets and keys
- Store: [To be filled by the organization: approved secret store]
- Which secrets exist: [list by name in the security LLD]
- Rotation: [To be filled by the organization: period, and how]

## 8. Logging, monitoring and detection
- What is logged: see logging_requirements.md.
- Where it goes: [To be filled by the organization: central log store or SIEM]
- Alerts and who responds: [To be filled by the organization: incident response process]

## 9. Build and supply chain security
- Source control protections: [branch protection, reviews, signed commits]
- Pipeline scans and gates: see sca_and_secrets_scanning.md.
- Artefacts: [SBOM, signing, provenance]

## 10. Environments
| Environment | Data allowed | Who has access | How it's separated from production |
|---|---|---|---|

## 11. Resilience and recovery
[Backups, restore tests, recovery time and point objectives: To be filled by the organization.]

## 12. Requirement coverage
| SR ID | Control area (section) | Detailed in (SC- in the security LLD) |
|---|---|---|

## 13. Zero Trust design
| Pillar | Design choice | Stage reached (see security_architecture_principles.md) |
|---|---|---|

## 14. Residual risks
| Risk | Why it remains | Accepted by | Review date |
|---|---|---|---|
| | | [To be filled by the organization] | |

## 15. Change log
| Version | Date | Change | By |
|---|---|---|---|
~~~~

## Done when

- [ ] Every trust boundary is drawn and has its checks listed.
- [ ] Every area (sections 3 to 11) is filled in, or marked "N/A" with a reason.
- [ ] Every "must" requirement maps to a control area.
- [ ] The threat model has been run against it, and the controls it asked for are added.
- [ ] It's approved by the security approver.

## Keeping it current

Update the security HLD when a trust boundary, the identity setup, the hosting, the network exposure or an integration changes. Each update triggers a threat model review for the change.
