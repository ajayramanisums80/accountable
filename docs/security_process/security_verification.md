# 10. Security verification and traceability

This activity joins all the others together. It works like QA acceptance testing: QA proves every business and functional requirement is met, and this proves every security and compliance requirement is met. It has three parts:

1. **One traceability matrix.** It starts in Plan and is filled in stage by stage. Each requirement's row follows it from its source through to its design, control, threats, tests and evidence.
2. **A gate at the end of each stage.** The gate checks the matrix and that stage's deliverables. Someone other than the author does the check. Problems are found while they're still cheap to fix.
3. **A final security verification before release.** It walks the whole matrix across all the stages and ends in a signed report. This is the one place that shows whether the system is secure enough to ship, and it's what an auditor asks for.

## At a glance

| | |
|---|---|
| **Main stage** | Every stage: the matrix starts in Plan, a gate closes each stage, and the final verification runs in Deploy |
| **Also used in** | Maintain: re-verify the affected rows on each change, and do a full re-verification every [To be filled by the organization: period] or each major release |
| **Owner** | [To be filled by the organization: role, usually the security champion] |
| **Gate reviewer** | [To be filled by the organization: role. Must be someone other than the author of the stage's deliverables.] |
| **Final sign-off** | [To be filled by the organization: role, usually the security team with the product owner] |
| **Deliverables** | `docs/security/security_verification.md`, holding the matrix, the gate records and the final verification report. Evidence goes in [To be filled by the organization: evidence store, or `docs/security/evidence/`]. |
| **Referenced from** | The project's AGENTS.md, the plan (each stage ends with its gate), the status file, and every other activity file (each feeds columns of the matrix) |

## Standards it draws on

| Source | What to take from it |
|---|---|
| NIST SSDF (SP 800-218) PO.4 | Define and use criteria for software security checks at each stage |
| NIST SP 800-53 Rev. 5, CA-2 and SA-11 | Control assessments; developer testing and evaluation |
| ISO/IEC 27001:2022 | Annex A 8.29 (security testing in development and acceptance), 8.25 (secure development life cycle), 8.32 (change management); clause 9 (monitoring, measurement and internal audit) |
| OWASP ASVS | The verification standard each requirement is checked against |
| OWASP SAMM, Verification function | Architecture assessment, requirements-driven testing, security testing |
| Company audit and evidence rules | [To be filled by the organization: what evidence is kept, where, and for how long] |

## How the matrix fills up

There is one row for each SR- requirement. Each stage fills in its own columns.

| Stage | Columns filled | From |
|---|---|---|
| Plan | SR ID, requirement, source, priority, how verified, compliance mapping (ASVS, ISO 27001, NIST and company policy) | security_requirements.md |
| Design | Principles (AP-, SAP-), controls (SC-), threats (T-), privacy risks (PR-), suppliers (SUP-), planned test cases (ST-) | Principles, security HLD and LLD, threat model, PIA, third-party risk, test plan |
| Build | Where it's built (file or setting), code review reference, scan status | Code, reviews, scans |
| Test | Test result, pen test findings (PT-), log events (LOG-) and validation result, evidence link | Test runs, pen test report, log validation |
| Deploy | Final status and sign-off | Final verification |

Row status moves through these values: Planned, Designed, Built, Verified, then **Met**, **Met with exception** (an approved exception exists) or **Not met**.

## Reverse checks

The matrix runs from each requirement forward. The reverse checks catch the work nothing points at:

| Check | Why |
|---|---|
| Every high or critical threat (T-) has a control (SC-) or an approved acceptance | No known risk left unhandled |
| Every control (SC-) links to a requirement or a threat | No controls without a reason, and no requirements missing from the list |
| Every security test case (ST-) links to an SR-, T- or SC- | Tests prove something that matters |
| Every pen test finding (PT-) links to an SR- or T-, or added a new one | Gaps in the requirements or threat model get fixed too |
| Every required log event (LOG-) links to an SR- or T- | Logging is purposeful |
| Every privacy risk (PR-) has a control or an approved acceptance | The PIA is carried through |
| Every supplier (SUP-) holding data is assessed and approved | Third parties are covered |
| Every open vulnerability (VULN-) is within its fix time or has an exception | Nothing is overdue |

## Stage gates

A gate closes each stage. The reviewer checks the items, records the result in the gate record, and lists any conditions with an owner and a due date.

Results:
- **Pass:** the stage is done.
- **Pass with conditions:** the next stage can start, but the conditions must be closed before the next gate.
- **Fail:** the stage isn't done.

### G1: End of Plan

- [ ] Security requirements are approved. Every SR- has a source, a priority and a way to verify it.
- [ ] Every company placeholder in the requirements is filled in, or has an owner and a due date.
- [ ] The privacy screening is done, and a full PIA is started if required (11).
- [ ] The supplier list is started, and every supplier that will hold data is identified (14).
- [ ] Secure coding standards are agreed (2), and so are the AI agent rules (15).
- [ ] Logging requirements are drafted (9).
- [ ] The matrix has a row for every SR-, with its compliance mapping.

### G2: End of Design (security design review)

- [ ] Architecture principles (3) and security architecture principles (4) are approved.
- [ ] The four design documents are approved (5), and the security HLD covers every trust boundary.
- [ ] The threat model is done (6). Every high or critical threat has a control or an approved acceptance.
- [ ] The PIA is done if required, and its controls are in the requirements and the design (11).
- [ ] Suppliers that hold data are assessed (14).
- [ ] The pipeline, environments and hosting design is agreed (13).
- [ ] The security test plan has at least one ST- case for every SR- and every high or critical T- (16).
- [ ] The incident contacts and the vulnerability disclosure route are planned (12).
- [ ] Every matrix row has its design columns filled. The reverse checks pass for threats, controls and privacy risks.

### G3: End of Build (for each release or major feature)

- [ ] Every SC- control is built where the security LLD says.
- [ ] Code reviews used the checklist in the secure coding standards.
- [ ] Type checks, linters and SAST pass.
- [ ] The SCA and secret scans pass at the agreed thresholds (7).
- [ ] The automated security test cases are written and pass (16).
- [ ] The architecture and security LLDs match the code.
- [ ] The pipeline and infrastructure settings match their design (13).
- [ ] No exceptions without approval.
- [ ] Every matrix row has its build columns filled.

### G4: End of Test

- [ ] The full test suite passes, including every ST- case.
- [ ] The penetration test is done (8). Its findings are fixed and retested, or have approved exceptions.
- [ ] Log validation checks LV-01 to LV-07 pass (9).
- [ ] The scans are clean on the release candidate (7).
- [ ] Privacy controls are tested (11).
- [ ] Every matrix row has a test result and an evidence link. All the reverse checks pass.

### G5: Deploy (release gate and final verification)

- [ ] G1 to G4 passed, and all their conditions are closed.
- [ ] The final verification report is complete and signed (see the template).
- [ ] The SBOM is made and stored with the release (7).
- [ ] Logs reach the central store and the alerts reach a person: LV-08 and LV-09 (9).
- [ ] The production configuration matches the security LLD and the pipeline and infrastructure baseline (13).
- [ ] Incident response is ready: contacts, runbooks, and a published disclosure route (12).
- [ ] Supplier contracts and data processing agreements are signed (14).
- [ ] [To be filled by the organization: change approval step]

### G6: Maintain (recurring)

- [ ] For each change, the affected matrix rows are identified and re-verified. The relevant gate items are re-run.
- [ ] Every [To be filled by the organization: period], a full re-verification is done and the report updated.
- [ ] Open vulnerabilities, exceptions and risk acceptances are reviewed, and expired ones closed or renewed.

## Evidence

- **What counts as evidence:**
  - test run output;
  - scan reports;
  - the pen test report and retest;
  - review records (pull request links);
  - configuration exports;
  - signed approvals.
- **Linking it:** link the evidence from the matrix row, not just from the gate. An auditor follows the row.
- **What it must not contain:** secret values, real personal data or full exploit details outside the restricted store.
- **Retention:** keep evidence for [To be filled by the organization: retention for audit evidence].

## Compliance view

Because each row carries its compliance mapping, filtering the matrix by framework gives you a compliance report, for example every ISO 27001 Annex A control with the rows that meet it and their status. Do this for each framework the company is audited against: [To be filled by the organization: frameworks and audit cycle].

## Template

~~~~markdown
# Security verification: [Project: name]

| Version | Date | Owner | Release |
|---|---|---|---|
| [Version] | [Date] | [Owner] | [Project: release or commit] |

## 1. Requirements traceability matrix
| SR ID | Requirement | Priority | Compliance mapping (ASVS / ISO / NIST / policy) | Principles (AP-, SAP-) | Controls (SC-) | Threats (T-) | Privacy (PR-) | Built in | Tests (ST-, LV-) | Pen test (PT-) | Result | Evidence | Status |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| SR-001 | | M | | | | | | | | | | | Planned |

## 2. Reverse checks
| Check | Result | Gaps found | Action |
|---|---|---|---|
| High or critical threats without a control or acceptance | | | |
| Controls without a requirement or threat | | | |
| Test cases without a link | | | |
| Pen test findings without a link | | | |
| Log events without a link | | | |
| Privacy risks without a control or acceptance | | | |
| Suppliers holding data not approved | | | |
| Vulnerabilities past their fix time without an exception | | | |

## 3. Gate records
| Gate | Date | Reviewer | Result (Pass / Pass with conditions / Fail) | Conditions (owner, due) | Evidence |
|---|---|---|---|---|---|
| G1 Plan | | | | | |
| G2 Design | | | | | |
| G3 Build | | | | | |
| G4 Test | | | | | |
| G5 Deploy | | | | | |

## 4. Exceptions and risk acceptances in force
| Item (SR-, T-, PR-, VULN-, PT-) | Reason | Compensating control | Approved by | Expires |
|---|---|---|---|---|

## 5. Final security verification report

### 5.1 Summary
[Two or three paragraphs: what was verified, the overall result, the main residual risks.]

| Status | Must requirements | Should requirements |
|---|---|---|
| Met | | |
| Met with exception | | |
| Not met | | |

### 5.2 Open items at release
| Item | Severity | Why open | Owner | Due |
|---|---|---|---|---|

### 5.3 Residual risk statement
[What risk the release carries, in plain words.]

### 5.4 Sign-off
| Role | Name | Decision | Date |
|---|---|---|---|
| Security | [To be filled by the organization] | Release / Release with conditions / Do not release | |
| Product owner | | | |
| [To be filled by the organization: other approvers] | | | |

## 6. Change log
| Version | Date | Change | By |
|---|---|---|---|
~~~~

## Done when

- [ ] The matrix has a row for every requirement, and every row has a final status.
- [ ] The gates G1 to G5 are recorded, and all their conditions are closed.
- [ ] Every reverse check passes, or its gaps have approved exceptions.
- [ ] The final verification report is signed.

## Keeping it current

The matrix lives as long as the system does:
- When something changes, mark the affected rows "Designed" or "Built" again until they're re-verified.
- When a requirement, threat or control is added, add or update its row in the same change.
- Re-run the full verification every [To be filled by the organization: period].
