# 11. Privacy impact assessment (PIA / DPIA)

A privacy impact assessment checks how the system handles personal data, what could harm the people the data is about, and what reduces that harm. It's a separate job from the threat model. The threat model protects the system from attackers. The PIA also asks whether the data should be collected at all, whether its use is fair and lawful, and whether people can use their rights over it.

Under GDPR this is a data protection impact assessment (DPIA), and it's required when processing is likely to be high-risk. Other laws have similar duties.

## At a glance

| | |
|---|---|
| **Main stage** | Plan (a screening decides whether a full PIA is needed); Design (the full assessment, alongside the threat model) |
| **Also used in** | Test (privacy controls are tested); Deploy (records of processing updated); Maintain (reviewed on change) |
| **Owner** | [To be filled by the organization: role, usually the product owner] |
| **Advises** | [To be filled by the organization: data protection officer (DPO) or privacy team] |
| **Approver** | [To be filled by the organization: role] |
| **Deliverables** | `docs/security/privacy_impact_assessment.md` (screening, plus the full PIA if needed), privacy risks (PR-), privacy requirements added to security_requirements.md, and an updated record of processing |
| **Referenced from** | security_requirements.md (privacy section), threat_model.md (LINDDUN), security_verification.md and the project's AGENTS.md |

## Standards and laws it draws on

| Source | What to take from it |
|---|---|
| GDPR Article 35 | When a DPIA is required, and what it must contain |
| GDPR Articles 5, 25 and 30 | Data protection principles, privacy by design and default, records of processing |
| GDPR Article 36 | Consulting the supervisory authority if high risk remains |
| ISO/IEC 29134 | How to run a privacy impact assessment |
| ISO/IEC 27701 | Privacy information management, extending ISO 27001 |
| ISO/IEC 27001:2022 Annex A 5.34 | Privacy and protection of PII |
| NIST Privacy Framework | Privacy risk outcomes |
| LINDDUN | Privacy threat categories: Linking, Identifying, Non-repudiation, Detecting, Data disclosure, Unawareness, Non-compliance |
| Other laws that apply | [To be filled by the organization: for example UK GDPR, CCPA/CPRA, HIPAA, PIPEDA, sector rules] |
| Company privacy policy and PIA procedure | [To be filled by the organization: reference] |

## How to do it

1. **Screen (Plan).**
   - Answer the screening questions in the template.
   - If the system processes no personal data, record that and stop.
   - If two or more high-risk criteria apply, or the company procedure says so, a full PIA is required.
   - Otherwise, record the decision and the reason.
2. **Map the data (Design).** For each piece of personal data, record:
   - whose it is;
   - why it's needed;
   - its lawful basis ([To be filled by the organization: legal or privacy team confirms]);
   - its source, where it's stored and who can see it;
   - how long it's kept;
   - whether it leaves the country, and which suppliers process it.
3. **Check necessity and proportionality.** Is each item needed for the purpose? Could less data, or pseudonymised data, do the job?
4. **Find the privacy risks** to the people involved, using the LINDDUN categories. Give each one an ID (PR-001 onward), with its likelihood and severity.
5. **Choose the controls:**
   - Add them to security_requirements.md as SR- requirements in the privacy section, so they go through the matrix and tests.
   - Add privacy threats to the threat model.
6. **Get advice and approval.** Record the DPO's advice and the approver's decision. If high risk remains, follow the company process for consulting the regulator.
7. **Test (Test stage).** Prove the privacy controls work: data minimisation in API responses, retention and deletion jobs, export and deletion requests, masking in logs.
8. **Update the records** of processing at Deploy, as [To be filled by the organization: who keeps the records] requires.

## Template

~~~~markdown
# Privacy impact assessment: [Project: name]

| Version | Date | Owner | DPO advice given | Approved by |
|---|---|---|---|---|
| [Version] | [Date] | [Owner] | [To be filled by the organization] | [To be filled by the organization] |

## 1. Screening
Does the system process personal data? [Yes / No]

| High-risk criterion | Applies? | Notes |
|---|---|---|
| Evaluating or scoring people (profiling) | | |
| Automated decisions with legal or similar effect | | |
| Systematic monitoring of people | | |
| Special category or highly personal data (health, finance, biometrics, children) | | |
| Large scale | | |
| Matching or combining datasets | | |
| Vulnerable people (employees, patients, children) | | |
| New technology, including AI | | |
| Stops people using a service or a right | | |
| [To be filled by the organization: company criteria] | | |

Decision: [Full PIA required / Not required], because [reason].

## 2. Data map
| Data item | Whose | Purpose | Lawful basis | Source | Stored in | Who can see it | Retention | Leaves the country? | Processors (SUP-) |
|---|---|---|---|---|---|---|---|---|---|
| | | | [To be filled by the organization] | | | | [To be filled by the organization] | | |

## 3. Necessity and proportionality
| Data item | Needed? | Could less or pseudonymised data work? | Decision |
|---|---|---|---|

## 4. Rights of the people involved
| Right | How it's met | Who handles it |
|---|---|---|
| Be informed (privacy notice) | | |
| Access and export | | |
| Correction | | |
| Deletion | | |
| Objection or restriction | | |
| [To be filled by the organization: others that apply] | | |

## 5. Privacy risks
| ID | LINDDUN category | Risk to the people involved | Likelihood | Severity | Control (SR-, SC-) | Residual risk | Status |
|---|---|---|---|---|---|---|---|
| PR-001 | | | | | | | |

## 6. Advice and decision
- DPO advice: [To be filled by the organization]
- Decision: [Proceed / Proceed with conditions / Do not proceed]
- Regulator consultation needed? [Yes / No]
- Approved by: [To be filled by the organization], [Date]

## 7. Review log
| Date | Trigger | What changed | By |
|---|---|---|---|
~~~~

## Done when

- [ ] The screening is recorded, with its decision and reason.
- [ ] If a full PIA is needed: the data map is complete, every risk has a control or an approved acceptance, and the privacy controls are in the requirements.
- [ ] The DPO's advice and the approver's decision are recorded.
- [ ] Privacy controls have test cases in the security test plan.

## Keeping it current

Review the PIA when any of these changes:
- the personal data collected;
- what it's used for;
- the suppliers that process it;
- where it's stored or sent;
- its retention.

Also review it after any personal data breach, and at least every [To be filled by the organization: period].
