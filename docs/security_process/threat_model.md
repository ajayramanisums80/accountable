# 6. Threat modelling

Threat modelling works out what could go wrong with the design and what to do about it, before the code is built. Each threat found becomes a control (SC-), a test, or a risk accepted on the record.

## At a glance

| | |
|---|---|
| **Main stage** | Design, after the architecture and security HLDs are drafted and before the LLDs are finished |
| **Also used in** | Build (updated when the design changes); Test (the pen test uses it to aim); Maintain (reviewed on change, after incidents and pen test findings, and at least every [To be filled by the organization: period]) |
| **Owner** | [To be filled by the organization: role, usually the security champion] |
| **Who takes part** | Tech lead, a developer who knows each area, the product owner, and the security team for high-risk systems |
| **Approver** | [To be filled by the organization: role. Risk acceptances need the approver named in the company risk policy.] |
| **Deliverables** | `docs/security/threat_model.md`, a data flow diagram, a threat register (T-), mitigation tasks in the plan, and a record of each risk acceptance |
| **Referenced from** | security_architecture_hld.md, security_architecture_lld.md, penetration_testing.md, the plan and the project's AGENTS.md |

## Standards and methods

| Source | Use |
|---|---|
| Threat Modeling Manifesto: the four questions | The overall shape: What are we working on? What can go wrong? What are we going to do about it? Did we do a good job? |
| STRIDE | Finding security threats for each part of the data flow diagram |
| LINDDUN | Finding privacy threats, where personal data is involved |
| OWASP Top 10, API Security Top 10, ASVS | Checklists, so no common class is missed |
| OWASP Top 10 for LLM Applications, MITRE ATLAS | Only if the system uses AI models or agents |
| MITRE ATT&CK and CAPEC | Attacker techniques and attack patterns, for infrastructure and deeper analysis |
| OWASP Risk Rating Methodology | Default rating if the company has none |
| NIST SP 800-53 RA-3, ISO/IEC 27001:2022 clause 6.1 and 8.27 | Risk assessment as part of the company's controls |
| Company risk methodology | [To be filled by the organization: reference, rating scale and approval levels] |

### STRIDE in short

| Letter | Threat | The property it breaks | Typical controls |
|---|---|---|---|
| S | Spoofing | Authentication | Strong sign-in, MFA, service identity, host and origin checks |
| T | Tampering | Integrity | Validation, parameterised queries, signatures, TLS |
| R | Repudiation | Non-repudiation | Audit logs with the user, time and outcome, protected from change |
| I | Information disclosure | Confidentiality | Access checks, encryption, plain error messages, no data in logs |
| D | Denial of service | Availability | Rate, size and time limits; scaling; timeouts |
| E | Elevation of privilege | Authorisation | Deny by default, per-record checks, least privilege |

### Tools (examples)

- OWASP Threat Dragon, the Microsoft Threat Modeling Tool, pytm or Threagile.
- A Markdown table with a Mermaid diagram is enough for most projects.
- An AI assistant can draft the diagram and a first list of threats from the code and the HLDs. A person who knows the system reviews every entry, and the team decides the ratings.

[To be filled by the organization: approved threat modelling tool, if any]

## How to do it

1. **What are we working on?**
   - Draw the data flow diagram from the HLDs: external actors, processes, data stores, data flows and trust boundaries.
   - List the assets worth protecting and the entry points.
   - Write down your assumptions, for example "the proxy terminates TLS".
2. **What can go wrong?**
   - Walk each element and each flow that crosses a trust boundary. Apply STRIDE, and LINDDUN where personal data flows.
   - Check against the OWASP lists.
   - Write each threat as a short scenario: "An attacker who ... can ... because ..., leading to ...".
3. **What are we going to do about it?**
   - Rate each threat for likelihood and impact with the company method.
   - For each one, choose to mitigate it (name the SC- control), remove the feature, transfer the risk, or accept it.
   - An accepted risk needs the named approver and a review date.
   - Every mitigation becomes a task in the plan and an abuse-case test (ST-) in [security_test_plan.md](security_test_plan.md).
   - Personal data threats are shared with the privacy impact assessment (PR-), and risks from outside services with third_party_risk.md.
4. **Did we do a good job?**
   - Check that every boundary crossing was walked, every high or critical threat has a control or an approved acceptance, and every control has a test.
   - After the pen test, add any finding the model missed, and note why it was missed.

Hold the session in the Design stage, in one or two sittings of one to two hours. For a change in Build or Maintain, review only the part of the diagram that changed.

## Template

~~~~markdown
# Threat model: [Project: name]

| Version | Date | Owner | Participants | Approved by |
|---|---|---|---|---|
| [Version] | [Date] | [Owner] | [names or roles] | [To be filled by the organization] |

Based on: architecture_hld.md (v[n]), security_architecture_hld.md (v[n]).
Rating method: [To be filled by the organization: risk method, or "OWASP Risk Rating Methodology"]

## 1. What are we working on?

### 1.1 System description
[Project: a short summary, linking to the HLD.]

### 1.2 Data flow diagram
```mermaid
flowchart LR
  user([User]) -- HTTPS --> proxy[Reverse proxy]
  proxy -- HTTP --> api[API process]
  api -- SQL --> db[(Database)]
  subgraph TB1[Trust boundary: internet to edge]
    proxy
  end
```
| ID | Element | Type (actor, process, store, flow) | Trust zone |
|---|---|---|---|
| E1 | | | |

### 1.3 Assets
| Asset | Why it matters | Classification |
|---|---|---|

### 1.4 Entry points
| Entry point | Who can reach it | Authentication |
|---|---|---|

### 1.5 Assumptions
| Assumption | If it's wrong |
|---|---|

## 2. What can go wrong? (threat register)
| ID | Element or flow | STRIDE / LINDDUN | Threat scenario | Likelihood | Impact | Risk | Response | Control (SC-) | Test | Requirement (SR-) | Status |
|---|---|---|---|---|---|---|---|---|---|---|---|
| T-001 | | | | | | | Mitigate / Remove / Transfer / Accept | | | | Open / Done |

## 3. What are we going to do about it?

### 3.1 Mitigation tasks
| Threat | Task | Plan item | Owner | Due |
|---|---|---|---|---|

### 3.2 Risk acceptances
| Threat | Why accepted | Compensating control | Approved by | Date | Review date |
|---|---|---|---|---|---|
| | | | [To be filled by the organization: approver by risk level] | | |

## 4. Did we do a good job?
- [ ] Every trust-boundary crossing walked with STRIDE.
- [ ] Privacy threats covered (LINDDUN) where personal data flows.
- [ ] Every high or critical threat has a control or an approved acceptance.
- [ ] Every control has a test.
- [ ] Pen test findings compared with this model. Missed threats added: [list].

## 5. Review log
| Date | Trigger (design change, incident, pen test, scheduled) | What changed | By |
|---|---|---|---|
~~~~

## Done when

- [ ] The data flow diagram matches the HLDs and shows every trust boundary.
- [ ] Every element on a boundary has been walked with STRIDE.
- [ ] Every threat has a rating and a response.
- [ ] Every high or critical threat has a control (SC-) with a test, or an approved acceptance.
- [ ] The mitigation tasks are in the plan, and each one has an ST- case in the security test plan.
- [ ] The threats are linked in the traceability matrix (security_verification.md), ready for the Design gate (G2).

## Keeping it current

Review the part of the model that's affected by any of these:
- a new feature, integration, data type or trust boundary;
- a change of hosting or identity setup;
- a security incident;
- a pen test finding the model didn't predict.

Also do a full review every [To be filled by the organization: period].
