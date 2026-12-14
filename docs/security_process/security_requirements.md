# 1. Security and compliance requirements

This document lists what the system must do to stay secure and to meet its legal and company obligations. It's written before anything is designed, and every later activity checks back against it.

## At a glance

| | |
|---|---|
| **Main stage** | Plan |
| **Also used in** | Design (each requirement maps to a control); Test (each requirement has a check); Maintain (reviewed on change) |
| **Owner** | [To be filled by the organization: role, usually the product owner with the security champion] |
| **Approver** | [To be filled by the organization: role, usually the security team] |
| **Deliverable** | `docs/security/security_requirements.md`, filled in from the template below and signed off |
| **Referenced from** | The project's AGENTS.md, the spec's Security section, the plan's acceptance criteria, and the traceability matrix in security_verification.md (one row per requirement) |

## Standards it draws on

| Source | What to take from it |
|---|---|
| OWASP ASVS (current version) | Requirements you can test. Pick a level: L1 for low-risk systems; L2 for most business applications that hold business or personal data; L3 for high-value, high-trust or regulated systems. |
| OWASP Top 10 and OWASP API Security Top 10 | A coverage check: each item should be handled by at least one requirement. |
| OWASP Top 10 for LLM Applications | Only if the system calls AI models or runs AI agents. |
| NIST SP 800-218 (SSDF) | The development practices the team commits to: Prepare the Organization (PO), Protect the Software (PS), Produce Well-Secured Software (PW), Respond to Vulnerabilities (RV). |
| NIST SP 800-53 Rev. 5 | Control families, where the work is regulated or for government: AC (access control), AU (audit), CM (configuration), IA (identification and authentication), SC (system and communications protection), SI (system integrity), SA (acquisition and development), RA (risk assessment), SR (supply chain). |
| NIST CSF 2.0 | The company-level outcomes the project contributes to: Govern, Identify, Protect, Detect, Respond, Recover. |
| NIST SP 800-207 and the CISA Zero Trust Maturity Model | Zero Trust tenets: no trust from network location alone; every request authenticated and authorised; least privilege; access decided per session; continuous monitoring. |
| ISO/IEC 27001:2022 Annex A | The company controls that apply to software work. These are mainly 5.15 (access control), 5.34 (privacy and PII), 8.5 (secure authentication), 8.9 (configuration management), 8.12 (data leakage prevention), 8.15 (logging), 8.16 (monitoring), 8.24 (cryptography), and 8.25 to 8.33 (secure development). |
| Company security policies | [To be filled by the organization: see section 4.3 of the template] |
| Laws, regulations and contracts | [To be filled by the organization: for example GDPR, HIPAA, PCI DSS, SOC 2 commitments, sector rules, customer contracts] |

## Inputs

- The project's intent or brief, and the spec.
- What data the system holds and where it comes from.
- Who uses the system, from where, and on what devices.
- Where it runs: a laptop, an on-site server, the cloud, or a third party.
- The company's policies and the regulations that apply.

## How to do it

1. **Describe the system** in five to ten lines: users, data, where it runs, and what it connects to.
2. **Classify the data** with the company's classification scheme ([To be filled by the organization: scheme and reference]). Note what is personal data.
3. **Choose the ASVS level** and record why. When in doubt, choose L2.
4. **List the obligations:** the laws, contracts and company policies that apply. Fill section 4 of the template with their references.
5. **Write the requirements** in the categories in section 5 of the template. The starter rows are a sensible default for most web applications. For each requirement:
   - keep it, change it, or mark it "Not applicable" with a reason;
   - give it an ID (SR-001 onward), a source (the standard or policy it comes from), a priority (must or should), and how it will be verified (automated test, scan, penetration test, review or log check).
6. **Check coverage.** Every OWASP Top 10 item and every Zero Trust tenet in section 6 should map to at least one requirement, or carry a reason why it doesn't apply.
7. **Get sign-off** from the approver.
8. **Link it in.** Link the document from the spec. Copy every "must" requirement into the plan as an acceptance criterion, keeping its SR- ID. Add one row for each requirement to the traceability matrix in [security_verification.md](security_verification.md), with its compliance mapping. The Plan gate (G1) checks this.

A requirement marked not applicable without a reason counts as missing.

## Template

~~~~markdown
# Security and compliance requirements: [Project: name]

| Version | Date | Owner | Approved by |
|---|---|---|---|
| [Version] | [Date] | [Owner] | [To be filled by the organization: approver] |

## 1. System summary
[Project: five to ten lines: users, data, where it runs, connections to other systems.]

## 2. Data classification
Classification scheme: [To be filled by the organization: scheme name and reference]

| Data | Classification | Personal data? | Where stored | Who can see it | Retention |
|---|---|---|---|---|---|
| [Project] | [To be filled by the organization: level] | | | | [To be filled by the organization] |

## 3. Risk level and ASVS level
- Business impact if breached: [Project: low / medium / high, with a reason]
- ASVS level: [Project: L1 / L2 / L3], because [reason]

## 4. Obligations

### 4.1 Laws and regulations
[To be filled by the organization: the laws that apply, with references.]

### 4.2 Contracts and customer commitments
[To be filled by the organization: commitments such as SOC 2, customer security schedules and data processing agreements.]

### 4.3 Company security policies
| Policy | Reference (name, ID, version) | Applies? | Notes |
|---|---|---|---|
| Information security policy | [To be filled by the organization] | | |
| Access control policy | [To be filled by the organization] | | |
| Data classification and handling policy | [To be filled by the organization] | | |
| Cryptography and key management policy | [To be filled by the organization] | | |
| Secure development policy | [To be filled by the organization] | | |
| Logging and monitoring policy | [To be filled by the organization] | | |
| Vulnerability management policy (fix times by severity) | [To be filled by the organization] | | |
| Third-party and open-source software policy | [To be filled by the organization] | | |
| Cloud and hosting policy | [To be filled by the organization] | | |
| Incident response policy | [To be filled by the organization] | | |
| Backup and recovery policy | [To be filled by the organization] | | |
| Data retention and deletion policy | [To be filled by the organization] | | |
| Privacy policy | [To be filled by the organization] | | |
| Acceptable use of AI tools policy | [To be filled by the organization] | | |
| [Other] | [To be filled by the organization] | | |

## 5. Requirements

Priority: M = must, S = should. Verified by: T = automated test, SC = scan, PT = penetration test, R = review, L = log check.

### 5.1 Identity and authentication
| ID | Requirement | Source | Priority | Verified by | Status |
|---|---|---|---|---|---|
| SR-001 | Every user and every service is identified before it can read or change data. | ASVS authentication chapter; NIST 800-207; ISO 8.5 | M | T, PT | |
| SR-002 | Sign-in uses the company identity provider ([To be filled by the organization: IdP]) with multi-factor authentication for [To be filled by the organization: which users]. | Company access control policy | M | R, PT | |
| SR-003 | Repeated failed sign-ins are slowed or locked, and the lockout is logged. | ASVS | M | T, L | |

### 5.2 Access control
| ID | Requirement | Source | Priority | Verified by | Status |
|---|---|---|---|---|---|
| SR-010 | Access is denied by default, and every request is checked on the server. | ASVS access control chapter; Saltzer and Schroeder | M | T, PT | |
| SR-011 | A user can only read or change records they are allowed to, checked per record. | OWASP API Security Top 10 (object-level authorisation) | M | T, PT | |
| SR-012 | Admin functions need an admin role, and each use is logged. | ISO 8.2; ASVS | M | T, L | |

### 5.3 Input, output and injection
| ID | Requirement | Source | Priority | Verified by | Status |
|---|---|---|---|---|---|
| SR-020 | All input is validated on the server against an allow-list of type, length, format and range. | ASVS validation chapter | M | T | |
| SR-021 | Database access uses parameterised queries only. | OWASP Top 10 (injection); CWE-89 | M | SC, PT | |
| SR-022 | Output is encoded for its context (HTML, attribute, URL, JavaScript). | ASVS encoding chapter; CWE-79 | M | T, PT | |

### 5.4 Data protection
| ID | Requirement | Source | Priority | Verified by | Status |
|---|---|---|---|---|---|
| SR-030 | All traffic beyond the local machine uses TLS [To be filled by the organization: minimum version, for example 1.2]. | ISO 8.24; NIST SC-8 | M | SC, PT | |
| SR-031 | Data classified [To be filled by the organization: level] or above is encrypted at rest. | Company cryptography policy | M | R | |
| SR-032 | Sensitive data never appears in URLs, logs or error messages. | ASVS; CWE-532 | M | T, L | |
| SR-033 | Data is kept only as long as the retention policy allows, then deleted. | ISO 8.10; privacy law | M | R | |

### 5.5 Secrets and keys
| ID | Requirement | Source | Priority | Verified by | Status |
|---|---|---|---|---|---|
| SR-040 | No secrets, keys or passwords in source code, config files in the repository, build output or logs. | NIST SSDF PS.1; ISO 8.24 | M | SC | |
| SR-041 | Secrets are kept in [To be filled by the organization: approved secret store] and rotated every [To be filled by the organization: period], and at once if exposed. | Company key management policy | M | R | |

### 5.6 Sessions and tokens
| ID | Requirement | Source | Priority | Verified by | Status |
|---|---|---|---|---|---|
| SR-050 | Session cookies are Secure, HttpOnly and SameSite. Sessions expire after [To be filled by the organization: idle and absolute timeouts]. | ASVS session chapter | M | T, PT | |
| SR-051 | Changes cannot be made from another website: CSRF protection, or an Origin check with an allow-list. | OWASP CSRF Prevention Cheat Sheet | M | T, PT | |

### 5.7 Errors and logging
| ID | Requirement | Source | Priority | Verified by | Status |
|---|---|---|---|---|---|
| SR-060 | Errors show users a plain message with no stack trace or internal detail. The detail is logged on the server. | ASVS error handling; CWE-209 | M | T, PT | |
| SR-061 | Security events are logged as set out in logging_requirements.md. | ISO 8.15; NIST AU-2 | M | L | |

### 5.8 Dependencies and supply chain
| ID | Requirement | Source | Priority | Verified by | Status |
|---|---|---|---|---|---|
| SR-070 | Dependencies are pinned with lock files and scanned on every change and on a schedule. | NIST SSDF PW.4, RV.1; ISO 8.8 | M | SC | |
| SR-071 | Known vulnerabilities are fixed within [To be filled by the organization: days per severity]. | Company vulnerability management policy | M | SC | |
| SR-072 | Each release has an SBOM. | NIST SSDF PS.3; EO 14028 guidance | S | SC | |

### 5.9 Configuration and hardening
| ID | Requirement | Source | Priority | Verified by | Status |
|---|---|---|---|---|---|
| SR-080 | Only expected host names and origins are served (host and CORS allow-lists). | ASVS configuration chapter | M | T, PT | |
| SR-081 | Security headers are set: CSP, HSTS, X-Content-Type-Options, frame-ancestors. | OWASP Secure Headers Project | M | SC, PT | |
| SR-082 | Development, test and production are separate. No real data in development or test without [To be filled by the organization: approval]. | ISO 8.31, 8.33 | M | R | |
| SR-083 | Debug modes and default accounts are off in production. | ISO 8.9 | M | SC, PT | |

### 5.10 Network and Zero Trust
| ID | Requirement | Source | Priority | Verified by | Status |
|---|---|---|---|---|---|
| SR-090 | Services listen only on the interfaces they need. Internal services are not reachable from the internet. | NIST 800-207; ISO 8.20, 8.22 | M | SC, PT | |
| SR-091 | Service-to-service calls are authenticated, even inside the network. | NIST 800-207 | S | R, PT | |

### 5.11 Availability and abuse
| ID | Requirement | Source | Priority | Verified by | Status |
|---|---|---|---|---|---|
| SR-100 | Request size, rate and time limits protect against misuse. | OWASP API Security Top 10 (resource consumption) | S | T, PT | |
| SR-101 | Backups are taken every [To be filled by the organization: period] and a restore is tested every [To be filled by the organization: period]. | Company backup policy; ISO 8.13 | M | R | |

### 5.12 Privacy
| ID | Requirement | Source | Priority | Verified by | Status |
|---|---|---|---|---|---|
| SR-110 | Only the personal data the feature needs is collected. | Privacy law; ISO 5.34 | M | R | |
| SR-111 | [To be filled by the organization: data subject rights such as export, correction and deletion] | Privacy law | | | |

### 5.13 AI use (only if the system calls AI models or agents)
| ID | Requirement | Source | Priority | Verified by | Status |
|---|---|---|---|---|---|
| SR-120 | Model output is treated as untrusted input: validated before use, and never executed directly. | OWASP Top 10 for LLM Applications | M | T, PT | |
| SR-121 | No secrets or [To be filled by the organization: data classes] are sent to external AI services. | Company AI use policy | M | R | |

### 5.14 Project-specific requirements
| ID | Requirement | Source | Priority | Verified by | Status |
|---|---|---|---|---|---|
| SR-2xx | [Project] | | | | |

## 6. Coverage check

### 6.1 OWASP Top 10
| Top 10 item (current edition) | Requirements that cover it |
|---|---|
| [Each item] | [SR- IDs, or "N/A: reason"] |

### 6.2 Zero Trust tenets (NIST SP 800-207)
| Tenet | Requirements that cover it |
|---|---|
| All data sources and computing services are resources | |
| All communication is secured regardless of network location | |
| Access is granted per session | |
| Access is decided by dynamic policy | |
| The integrity and security posture of assets is monitored | |
| Authentication and authorisation are dynamic and strictly enforced | |
| The state of assets, network and communications is collected and used | |

## 7. Exceptions
| SR ID | Why it can't be met now | Compensating control | Approved by | Review date |
|---|---|---|---|---|
| | | | [To be filled by the organization] | |

## 8. Change log
| Version | Date | Change | By |
|---|---|---|---|
~~~~

## Done when

- [ ] Every category has requirements, or "Not applicable" with a reason.
- [ ] Every "must" requirement says how it will be verified.
- [ ] Every company placeholder is filled in, or has an owner and a due date.
- [ ] The coverage check in section 6 is complete.
- [ ] The document is approved and linked from the spec, and its "must" requirements are in the plan.
- [ ] Every requirement has a row in the traceability matrix (security_verification.md).
- [ ] The privacy section reflects the privacy screening or the full PIA (privacy_impact_assessment.md).

## Keeping it current

Review the requirements when any of these happens:
- the scope or the data changes;
- a regulation or company policy changes;
- an incident or penetration test shows a gap.

Otherwise, review them at least every [To be filled by the organization: period]. Record each change in the change log, and update the plan and the tests.
