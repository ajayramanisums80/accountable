# 8. Penetration testing (AI-assisted)

A penetration test attacks the running system the way an attacker would, to find what the scans and reviews missed. Here an AI agent does most of the testing under rules set by a person. A person approves the scope, watches the run, and checks every finding before it's reported.

## At a glance

| | |
|---|---|
| **Main stage** | Test: after the features are complete and the scans are clean, before Deploy |
| **Also used in** | Maintain: after major changes, before big releases, and at least every [To be filled by the organization: period] |
| **Owner** | [To be filled by the organization: role, usually the security champion] |
| **Authorised by** | [To be filled by the organization: who can authorise testing, and the form or ticket used] |
| **Deliverables** | Scope and rules of engagement, written authorisation, `docs/security/pentest_report_[date].md` with its findings (PT-), the retest results, and the closure record |
| **Referenced from** | The plan's Test stage, the release gate, the project's AGENTS.md (where testing is allowed) and threat_model.md (findings feed back into it) |

## Standards it draws on

| Source | What to take from it |
|---|---|
| OWASP Web Security Testing Guide (WSTG) | The test categories and individual test cases |
| OWASP ASVS (at the project's level) | What "passing" means for each area |
| OWASP API Security Top 10 | API-specific tests |
| OWASP Top 10 for LLM Applications | Only if the system uses AI models or agents |
| NIST SP 800-115 | Planning, running and reporting technical security tests |
| PTES (Penetration Testing Execution Standard) | The phases of an engagement |
| CVSS (current version) | Rating each finding |
| ISO/IEC 27001:2022 Annex A 8.29 | Security testing in development and acceptance |
| Company penetration testing policy | [To be filled by the organization: reference] |

### When an independent test is also needed

An AI-assisted test run by the team is a strong regular check. Some systems also need a test by an independent tester:
- systems that hold sensitive or regulated data;
- systems open to the public internet;
- systems where a contract or a regulation asks for one, such as PCI DSS.

[To be filled by the organization: when an independent or third-party test is required, and the approved providers.]

## Safety rules

These apply to every run.

1. **Written authorisation first.** No testing until the scope and rules of engagement are signed by [To be filled by the organization: authoriser].
2. **Test environment only.** Test against [Project: test environment URL and hosts]. Never touch production unless the company explicitly approves it in writing.
3. **Test data only.** No real personal or customer data in the environment under test.
4. **Agent limits:**
   - The AI agent runs with only the tools and network access in the scope.
   - It has no production credentials and no access to the user's secret folders or personal accounts.
   - It doesn't install software outside an agreed sandbox.
5. **No damage.** No destructive actions outside the test database. Rate-limit the scanners. No denial-of-service testing unless the scope says so.
6. **Stop conditions:** stop and tell the owner if any of these happens:
   - real data shows up;
   - a host outside the scope responds;
   - the system becomes unstable;
   - a critical issue is found that needs fixing at once.
7. **Keep a record.** Log every command and request the agent runs, and keep it with the report.
8. **Keep findings private.** Store reports in [To be filled by the organization: restricted location]. Don't share them through public tools.

## Tools (examples)

| Purpose | Tools |
|---|---|
| AI agent | An AI coding agent (for example Claude Code) driving a browser (Playwright) and an HTTP client, following the scope file |
| Automated web scanner (DAST) | OWASP ZAP (baseline and full scans), Burp Suite |
| Template-based checks | Nuclei |
| TLS and headers | testssl.sh, the ZAP passive scan rules |
| Targeted checks | sqlmap (injection, only within scope), ffuf (content discovery, rate-limited) |

[To be filled by the organization: approved tools.]

## How to do it

1. **Scope and authorise.**
   - Fill in the scope section of the template: targets, the test accounts for each role, what's in and out of scope, the dates, the limits and the stop conditions.
   - Get it signed.
2. **Prepare.**
   - Deploy the release candidate to the test environment, with seed data and one test account per role.
   - Give the agent the scope file, the HLDs, the security LLD, the threat model and the API schema. Knowing the intended behaviour helps it find where the system departs from it.
3. **Map the system.**
   - The agent lists the pages, API endpoints, parameters, roles and trust boundaries.
   - Compare the list with the LLD. Anything not in the LLD is a finding in itself.
4. **Run the automated scans.** Run a ZAP baseline scan, then an authenticated full scan within the limits. Run TLS and header checks.
5. **Run the AI-guided tests,** working through the WSTG categories in the checklist below. Focus on the high-risk threats in the threat model, and on business logic the scanners can't understand.
6. **Verify.**
   - A person reproduces each candidate finding and removes the false positives.
   - Rate each real finding with CVSS, and link it to the requirement (SR-) and threat (T-) it breaks. Add it to the threat model if it wasn't predicted.
   - Record each real finding in the vulnerability register (VULN-, in vulnerability_and_incident_management.md) with its PT- ID, and add a regression case to the security test plan (ST-).
7. **Report** with the template below.
8. **Fix and retest.**
   - Fixes follow the fix times in the vulnerability management policy.
   - Each fix gets a regression test.
   - Retest each finding, and record the result.
9. **Close.** The owner signs off when no finding above [To be filled by the organization: level] is open, or the remaining ones have approved exceptions.

## Test checklist (by WSTG category)

| WSTG area | What to test |
|---|---|
| Information gathering | Exposed files, debug pages, version banners, source maps, API docs left open |
| Configuration and deployment | Host header handling, allowed HTTP methods, security headers, default accounts, directory listing, unwanted ports |
| Identity management | Registration, account enumeration, roles |
| Authentication | Brute force protection, password policy, MFA bypass, password reset, "remember me" |
| Authorisation | Accessing another user's records by changing IDs (IDOR, BOLA); calling admin functions as a normal user; skipping steps |
| Session management | Cookie flags, fixation, timeout, sign-out, CSRF on every change |
| Input validation | SQL and NoSQL injection, XSS (stored, reflected, DOM), command injection, path traversal, SSRF, mass assignment, oversized and out-of-range values |
| Error handling | Stack traces, internal paths and SQL in errors, differences that leak whether a record exists |
| Cryptography | TLS versions and ciphers, HSTS, weak tokens |
| Business logic | Limits and states the server should enforce, race conditions, replays, negative or huge numbers, workflow bypass |
| Client side | CORS settings, CSP, clickjacking, secrets in bundles, open redirects |
| API | Rate limits, pagination limits, unused methods, schema bypass |
| Logging (with activity 9) | Do the attacks above show up in the logs, with the right fields and no secrets? |
| AI features (if any) | Prompt injection, data leaking through model output, unsafe tool use by agents |

## AI agent brief (template)

Give the agent a brief like this, filled in, along with the signed scope.

```text
You are running an authorised penetration test.
Scope: [targets]. Out of scope: everything else, including [production hosts].
Authorisation: [reference]. Window: [dates and times].
Accounts: [test accounts and roles, from the test secret store, not in this text].
Limits: max [n] requests per second; no denial of service; no destructive actions
outside the test database; do not install software outside [sandbox].
Stop and report at once if: real data appears, an out-of-scope host responds,
the system becomes unstable, or you find a critical issue.
Method: OWASP WSTG categories in the checklist; focus on threats [T- IDs].
For each candidate finding record: endpoint, request, response, steps to
reproduce, and why it is a problem. Do not include secret values in notes.
Log every command you run to [log file].
```

## Template (report)

~~~~markdown
# Penetration test report: [Project: name], [Date]

| Version | Tested release | Environment | Testers (people and agents) | Authorised by |
|---|---|---|---|---|
| [Version] | [commit or tag] | [Project: test environment] | | [To be filled by the organization] |

## 1. Summary
[Two or three paragraphs: what was tested, the overall result, the top risks.]

| Severity | Found | Fixed | Accepted | Open |
|---|---|---|---|---|
| Critical | | | | |
| High | | | | |
| Medium | | | | |
| Low | | | | |
| Informational | | | | |

## 2. Scope and rules of engagement
- In scope:
- Out of scope:
- Accounts and roles used:
- Limits and stop conditions:
- Authorisation reference: [To be filled by the organization]

## 3. Method
[Tools and versions, WSTG categories covered, threat model version used, automated and AI-guided parts.]

## 4. Findings
### PT-001 [Title]
- **Severity:** [Critical / High / Medium / Low / Info], CVSS [vector and score]
- **Where:** [endpoint, page, component]
- **What happens:** [description]
- **Steps to reproduce:** [numbered steps, requests]
- **Evidence:** [trimmed request and response; no secrets]
- **Impact:** [what an attacker gains]
- **Fix:** [recommended change]
- **Breaks:** SR-[ ], T-[ ] (or "new threat, added as T-[ ]")
- **Status:** Open / Fixed in [commit] / Accepted (approved by, until)
- **Retest:** [date, result]

## 5. Areas tested with no findings
[The WSTG areas and the main checks that passed, so the next test knows what was covered.]

## 6. Limitations
[What couldn't be tested and why.]

## 7. Closure
| Item | Value |
|---|---|
| Retest date | |
| Open findings above the threshold | |
| Signed off by | [To be filled by the organization] |
~~~~

## Done when

- [ ] The scope was signed before testing started.
- [ ] Every WSTG area in the checklist was tested, or recorded as out of scope with a reason.
- [ ] Every finding was reproduced by a person, rated, and linked to SR- and T- IDs.
- [ ] The fixes have regression tests, and the retest passed.
- [ ] No finding above the agreed level is open, unless an approved exception covers it.
- [ ] The threat model was updated with any finding it missed.
- [ ] Findings are in the vulnerability register and linked in the traceability matrix, ready for the Test gate (G4).
- [ ] The report is stored in the restricted location, and the status file records the outcome.

## Keeping it current

Repeat the test:
- after changes to authentication, authorisation, trust boundaries or hosting;
- before major releases;
- at least every [To be filled by the organization: period].

Re-use the previous report's "Areas tested with no findings" to check nothing has regressed.
