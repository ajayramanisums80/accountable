# 16. Security test plan (abuse cases)

The security test plan turns each requirement, threat and control into test cases that run with the project's normal test suite. Many of them are abuse cases: tests that try what an attacker would try and expect to be refused. The penetration test (8) is exploratory and happens now and then. These tests repeat on every change, so a control that gets lost in a refactor is caught straight away.

## At a glance

| | |
|---|---|
| **Main stage** | Design (cases written from the requirements and threats) |
| **Also used in** | Build (automated tests written, test-first where possible); Test (run, with results recorded in the traceability matrix); Maintain (regression on every change; cases added from findings and incidents) |
| **Owner** | [To be filled by the organization: role, usually the security champion with QA] |
| **Approver** | [To be filled by the organization: role] |
| **Deliverables** | `docs/security/security_test_plan.md` (cases ST-), the automated tests in the test suite, and the results linked from security_verification.md |
| **Referenced from** | security_verification.md (G2 to G4), threat_model.md (each mitigation has a test), security_architecture_lld.md (each control's test), the plan's Test stage and the project's AGENTS.md |

## Standards it draws on

| Source | What to take from it |
|---|---|
| OWASP ASVS | Each requirement at the chosen level is something you can test |
| OWASP Web Security Testing Guide (WSTG) | Test ideas by category |
| OWASP Abuse Case Cheat Sheet | Writing abuse cases |
| OWASP SAMM, requirements-driven testing | Tests that come from the security requirements |
| NIST SSDF (SP 800-218) PW.8 | Test executable code to find vulnerabilities |
| NIST SP 800-53 Rev. 5 SA-11 | Developer testing and evaluation |
| ISO/IEC 27001:2022 Annex A 8.29 | Security testing in development and acceptance |
| Company test standards | [To be filled by the organization: reference] |

## Where test cases come from

| Source | Kind of case | Example |
|---|---|---|
| Each SR- requirement | Proves the requirement holds | "A sign-in with a wrong password fails and is logged" |
| Each T- threat | An abuse case: the attack fails | "User A requests user B's record by ID and is refused" |
| Each SC- control | Fails if the control is removed | "A request from an unlisted origin is refused with 403" |
| Each privacy control (PR-) | Proves the data handling | "Deleting an account removes its personal data" |
| Each LOG- event | The log validation checks (LV-) in logging_requirements.md | Linked, not repeated |
| Each PT- finding and incident | A regression test for the fix | "The payload from PT-004 is now refused" |

## Kinds of test

| Kind | Good for | Runs in |
|---|---|---|
| Unit | Validation rules, permission functions, encoding | Test command |
| API or integration | Authorisation by role and by record, error responses, limits, host and origin checks, CORS | Test command |
| End to end (browser) | CSRF, XSS in the real page, the session lifecycle, security headers | Test command |
| Configuration and start-up | Unsafe settings refused, debug off, required settings present | Test command |
| Automated DAST baseline | Headers, common misconfigurations, against the running test environment | CI (for example a ZAP baseline scan) |
| Manual | Things that can't be automated yet, recorded with steps | Before each release |

## Starter abuse cases

Adapt these to the project, and add one for every high or critical threat.

| ID | As an attacker I try to... | Expected |
|---|---|---|
| ST-001 | Read another user's record by changing its ID | Refused (403 or 404), and logged |
| ST-002 | Call an admin endpoint as a normal user | Refused, and logged |
| ST-003 | Set fields I shouldn't (role, owner, price) by adding them to the request | Ignored or refused |
| ST-004 | Inject SQL or a command through each text field | Treated as plain text, no error detail leaked |
| ST-005 | Store a script in a text field and have it run for another user | Shown as text, never run |
| ST-006 | Make a change from another website (cross-site request) | Refused |
| ST-007 | Send a request with a forged Host header | Refused |
| ST-008 | Send a huge, negative or malformed value | Refused with a clear message, no crash |
| ST-009 | Guess a password with many attempts | Slowed or locked, and logged |
| ST-010 | Trigger a server error and read internal detail | Plain message only. Detail logged on the server only. |
| ST-011 | Find a secret in the front-end bundle or a public file | None present (a secret scan of the build output) |
| ST-012 | Flood an endpoint | Rate-limited |
| ST-013 | Reuse a session after sign-out | Refused |
| ST-014 | Read a file outside the allowed folder through a path | Refused |

## How to do it

1. **Design:**
   - Write at least one case for every "must" SR- requirement and every high or critical T- threat.
   - Use the given, when, then form so a developer or an AI agent can write the test without guessing.
   - Link each case to its SR-, T- and SC- IDs.
2. **Build:**
   - Write the automated tests, ideally before the control.
   - Name each test after its case or reference the ST- ID in it, so results can be traced back.
   - The tests run in the project's normal test command.
3. **Test:**
   - Run the full suite, and run the manual cases.
   - Record the result of each case in the traceability matrix (security_verification.md) with a link to the evidence.
4. **Maintain:**
   - Every fix for a security finding or incident adds a case.
   - Removing or loosening a security test needs the same approval as removing the control.

## Template

~~~~markdown
# Security test plan: [Project: name]

| Version | Date | Owner | Approved by |
|---|---|---|---|
| [Version] | [Date] | [Owner] | [To be filled by the organization] |

Test command: [Project: command]
Test environment: [Project: environment]

## 1. Entry and exit criteria
- Entry (Test stage): build gate G3 passed; test environment deployed with test data only.
- Exit: every automated case passes; every manual case run; every failure fixed or covered by an approved exception.

## 2. Test cases
| ID | Title | Kind | Covers (SR-, T-, SC-, PR-) | Given / when / then | Automated test (file and name) | Last result | Date |
|---|---|---|---|---|---|---|---|
| ST-001 | | | | Given ..., when ..., then ... | | | |

## 3. Coverage check
| Item | Count | With at least one case | Missing |
|---|---|---|---|
| Must requirements (SR-) | | | |
| High or critical threats (T-) | | | |
| Controls (SC-) | | | |
| Privacy controls (PR-) | | | |

## 4. Manual cases run
| ID | Date | Tester | Result | Evidence |
|---|---|---|---|---|

## 5. Change log
| Version | Date | Change | By |
|---|---|---|---|
~~~~

## Done when

- [ ] Every "must" requirement, every high or critical threat and every control has at least one case.
- [ ] The automated cases run in the project's test command and pass.
- [ ] The results are recorded in the traceability matrix.

## Keeping it current

Add cases for new features, threats, findings and incidents in the same change as the fix or feature. Check coverage at each gate.
