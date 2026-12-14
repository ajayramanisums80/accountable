# 5d. Security architecture low-level design (LLD)

The security LLD gives the exact specification of each security control. It says what the control does, where it's implemented, what its settings are, which requirements and threats it covers, and which test proves it works. Penetration testers and reviewers check the built system against this document.

## At a glance

| | |
|---|---|
| **Main stage** | Late Design, after the threat model has named the controls |
| **Also used in** | Build (updated in the same change as the code); Test (the checklist for the pen test and review); Maintain |
| **Owner** | [To be filled by the organization: role, usually the security champion with the tech lead] |
| **Approver** | [To be filled by the organization: role, usually the security team] |
| **Deliverable** | `docs/security/security_architecture_lld.md` |
| **Referenced from** | security_architecture_hld.md, architecture_lld.md, threat_model.md, penetration_testing.md and the project's AGENTS.md |
| **Separate from** | The security HLD (5c), which gives the overall approach, and the architecture LLD (5b), which marks where each control sits with its SC- ID. |

## Standards it draws on

- OWASP ASVS: each control should meet the ASVS requirements at the chosen level.
- OWASP Cheat Sheet Series: the recommended settings for each control.
- NIST SP 800-53 Rev. 5: control descriptions, where the work is regulated.
- The company's hardening standards and cryptography policy: [To be filled by the organization: references].

## How to write it

1. List every control that the security HLD and the threat model call for, and give each one an SC- ID.
2. For each control, fill in the control card in the template.
3. Never put a secret value in this document. Name the secret and where it's stored.
4. Write the test first if you can, and link it on the card.
5. Update the card in the same change that alters the control.

## Template

~~~~markdown
# Security architecture low-level design: [Project: name]

| Version | Date | Owner | Approved by | Status |
|---|---|---|---|---|
| [Version] | [Date] | [Owner] | [To be filled by the organization] | Draft / Approved |

Inputs: security_architecture_hld.md (v[n]), threat_model.md (v[n]).

## 1. Control index
| SC ID | Control | Area | Requirements (SR-) | Threats (T-) | Test | Status |
|---|---|---|---|---|---|---|

## 2. Control cards
Repeat this card for each control.

### SC-001 [Control name]
- **What it does:**
- **Where implemented:** [file, module, middleware, proxy or cloud setting]
- **Settings:** [exact values]
- **Behaviour on failure:** [refuses with status ..., logs LOG-...]
- **Requirements met:** SR-
- **Threats handled:** T-
- **Principles:** SAP-
- **Test that proves it:** [ST- case from security_test_plan.md, with the test name and file; pen test case]
- **Logged as:** LOG-

## 3. Reference sections

### 3.1 Authentication flow
[Sequence diagram of sign-in, token or session issue, refresh and sign-out.]

| Setting | Value |
|---|---|
| Identity provider | [To be filled by the organization] |
| MFA required for | [To be filled by the organization] |
| Session idle timeout | [To be filled by the organization] |
| Session absolute timeout | [To be filled by the organization] |
| Cookie flags | Secure; HttpOnly; SameSite=[Lax/Strict] |

### 3.2 Authorisation matrix
| Action or endpoint | [Role 1] | [Role 2] | [Role 3] | Record-level rule |
|---|---|---|---|---|

### 3.3 Input validation by endpoint
| Endpoint | Field | Rule | On failure |
|---|---|---|---|

### 3.4 Host, origin and CORS settings
| Setting | Value per environment | Where set | Checked at start-up? |
|---|---|---|---|
| Allowed host names | | | |
| Allowed CORS origins | | | |
| Origin check for changes | | | |

### 3.5 Security headers
| Header | Value |
|---|---|
| Content-Security-Policy | |
| Strict-Transport-Security | [To be filled by the organization: max-age] |
| X-Content-Type-Options | nosniff |
| Referrer-Policy | |
| Permissions-Policy | |
| frame-ancestors (in CSP) | |

### 3.6 Rate and size limits
| Limit | Value | Where enforced | Response when exceeded |
|---|---|---|---|

### 3.7 Encryption
| Use | Algorithm and settings | Key location | Rotation |
|---|---|---|---|
| TLS | [To be filled by the organization: minimum version and cipher policy] | | |
| At rest | [To be filled by the organization] | | |

### 3.8 Secret and key inventory (names only, never values)
| Name | Used by | Stored in | Owner | Rotation period | Last rotated |
|---|---|---|---|---|---|

### 3.9 Service accounts and permissions
| Account | Used by | Permissions | Why needed | Review date |
|---|---|---|---|---|

### 3.10 Network rules
| Source | Destination | Port and protocol | Why |
|---|---|---|---|

### 3.11 Error responses
| Situation | Status | Message to user | Logged detail |
|---|---|---|---|

### 3.12 Hardening
| Component | Standard applied | Key settings |
|---|---|---|
| Operating system or container | [To be filled by the organization: for example CIS Benchmark] | |
| Database | [To be filled by the organization] | |
| Web server or proxy | [To be filled by the organization] | |

### 3.13 Pipeline and repository settings
| Setting | Value |
|---|---|
| Branch protection | |
| Required reviews | |
| Required checks (tests, scans) | |
| Signed commits or artefacts | |

## 4. Change log
| Version | Date | Change | By |
|---|---|---|---|
~~~~

## Done when

- [ ] Every control from the security HLD and the threat model has a card with an SC- ID.
- [ ] Every card names a test, and the test exists.
- [ ] Every company placeholder in the reference sections is filled in or has an owner.
- [ ] No secret values appear anywhere in the document.
- [ ] It's approved, and the architecture LLD marks each control's location by SC- ID.

## Keeping it current

The security LLD changes with the code and the configuration. Check it against the release at the release gate, and against the findings of each penetration test.
