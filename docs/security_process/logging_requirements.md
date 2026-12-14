# 9. Logging requirements and their validation

This activity sets what the system must log, in what form, where the logs go, how they're protected and how long they're kept. The Test stage then proves the logging does exactly that: every required event appears with the right fields, and no secret or personal data leaks into the logs.

## At a glance

| | |
|---|---|
| **Main stage** | Plan (requirements); Test (validation) |
| **Also used in** | Design (format, fields, destinations); Build (implementation); Deploy (logs reach the central store); Maintain (monitoring, alerts, retention, reviews) |
| **Owner** | [To be filled by the organization: role, usually the security champion with operations] |
| **Approver** | [To be filled by the organization: role, usually the security team, plus privacy for personal data in logs] |
| **Deliverables** | `docs/security/logging_requirements.md`, an event catalogue (LOG-), log validation tests with their results, the monitoring and alert configuration, and evidence of the retention settings |
| **Referenced from** | security_requirements.md (SR-061), the architecture and security LLDs, the plan's Test stage, the release gate and the project's AGENTS.md (never log secrets) |

## Standards it draws on

| Source | What to take from it |
|---|---|
| OWASP Logging Cheat Sheet | What to log, what never to log, and how to protect logs |
| OWASP Logging Vocabulary Cheat Sheet | Standard event names, such as `authn_login_fail` and `authz_fail` |
| OWASP ASVS, the security logging and error handling chapter | Logging requirements you can test |
| OWASP Top 10, the logging and monitoring failures risk | Why it matters |
| NIST SP 800-92 | Log management |
| NIST SP 800-53 Rev. 5, AU family | AU-2 event logging, AU-3 content of records, AU-6 review, AU-8 time stamps, AU-9 protection, AU-11 retention, AU-12 record generation |
| ISO/IEC 27001:2022 Annex A | 8.15 logging, 8.16 monitoring activities, 8.17 clock synchronisation |
| CWE-117 (log injection), CWE-532 (sensitive information in log files), CWE-778 (insufficient logging) | The weaknesses to rule out |
| Company logging and monitoring policy | [To be filled by the organization: reference] |
| Privacy law and the company privacy policy | [To be filled by the organization: what personal data may appear in logs, and for how long] |

## How to do it

1. **Plan:**
   - Fill in the event catalogue (template section 2) from the starter list below, the requirements and the threat model.
   - The Repudiation threats in the threat model each need an audit event.
   - Fill in retention, access and alerting from the company policy.
2. **Design:**
   - Choose a structured format (JSON lines), the standard fields, the destination and the protection.
   - Record them in the template and in the security LLD.
3. **Build:**
   - Log through one shared helper, so the fields and the escaping are the same everywhere.
   - Mark the source of each LOG- event in the architecture LLD.
4. **Test (validation):**
   - Write automated tests that trigger each event and check the entry (template section 7).
   - Run the leak tests with a canary secret.
   - Check that the penetration test's attacks show up in the logs.
5. **Deploy:** confirm that production logs reach the central store, the clock is synchronised, and the alerts fire to a real person.
6. **Maintain:**
   - Review the alerts and a sample of the logs every [To be filled by the organization: period].
   - Check the retention and the deletion jobs.
   - Add events when features or threats change.

## Starter event list

| Event (OWASP vocabulary where one exists) | When | Level |
|---|---|---|
| `authn_login_success` / `authn_login_fail` | Every sign-in attempt | INFO / WARN |
| `authn_login_lock` | An account is locked or throttled | WARN |
| `authn_password_change`, `authn_mfa_change` | Credential or MFA changes | INFO |
| `authz_fail` | Access refused by a permission check | WARN |
| `authz_admin` | Any admin action | INFO |
| `user_created`, `user_updated`, `privilege_permissions_changed` | Account and role changes | INFO |
| `input_validation_fail` (security-relevant ones only) | Input that looks like an attack, or keeps failing | WARN |
| `malicious_*`, `excess_rate_limit_exceeded` | Detected attack patterns, rate limits hit | WARN |
| Host or origin refused | Requests refused by the host or origin checks | WARN |
| `sys_startup`, `sys_shutdown` | Service lifecycle, including the effective security settings with no secret values | INFO |
| `sys_monitor_disabled` and configuration changes | Security settings changed at runtime | WARN |
| Unexpected error | Any unhandled exception, with the traceback, on the server only | ERROR |
| High-risk business actions | [Project: for example bulk delete, export, payment, approval] | INFO |
| Data export or bulk read | Large or unusual reads of sensitive data | INFO |

## Required fields

| Field | Format | Notes |
|---|---|---|
| `timestamp` | ISO 8601 in UTC, with milliseconds | From a synchronised clock (NTP) |
| `level` | DEBUG, INFO, WARN, ERROR | DEBUG is off in production |
| `event` | The vocabulary name | One name per kind of event |
| `outcome` | success or failure | |
| `service`, `environment`, `version` | Text | Which copy of the system wrote it |
| `request_id` | Text | Ties all the entries for one request together |
| `actor` | User or service ID (pseudonymous where policy requires) | Never a password or token |
| `source_ip` | IP address | Subject to [To be filled by the organization: privacy policy] |
| `target` | The resource type and ID acted on | |
| `message` | Short text | Untrusted parts escaped |
| `error_code` | Text | For errors |

## Never log

- Passwords, including failed ones.
- Session IDs, access tokens, refresh tokens, API keys, private keys and encryption keys.
- Connection strings that contain credentials.
- Full payment card numbers, or bank and government ID numbers.
- Whole request or response bodies that may hold any of the above.
- [To be filled by the organization: other data classes, and personal data beyond what the privacy policy allows]

When a value is needed for tracing, log a masked form or a one-way hash.

## Template

~~~~markdown
# Logging requirements: [Project: name]

| Version | Date | Owner | Approved by |
|---|---|---|---|
| [Version] | [Date] | [Owner] | [To be filled by the organization] |

Company logging and monitoring policy: [To be filled by the organization: reference]

## 1. Purpose
[What the logs are for: security detection, investigation, audit, troubleshooting.]

## 2. Event catalogue
| ID | Event name | Trigger | Level | Extra fields | Alert? | Source (component) | Requirement / threat |
|---|---|---|---|---|---|---|---|
| LOG-001 | authn_login_fail | Failed sign-in | WARN | reason | After [n] in [m] min | | SR-003, T- |

## 3. Format and fields
- Format: [Project: JSON lines / other]
- Standard fields: [list from the required fields table]
- Escaping of untrusted values: [how; CWE-117]
- Logging helper: [Project: module or function all code uses]

## 4. Never log
[List from the "Never log" section, plus company additions: To be filled by the organization.]

## 5. Destinations, protection and retention
| Log type | Destination | Who can read it | Integrity protection | Retention | Deletion method |
|---|---|---|---|---|---|
| Application | [To be filled by the organization: central store or SIEM] | [To be filled by the organization] | [To be filled by the organization: for example write-once storage] | [To be filled by the organization] | |
| Audit (security events) | | | | [To be filled by the organization] | |
| Access (proxy or web server) | | | | [To be filled by the organization] | |

Clock source: [To be filled by the organization: NTP servers]

## 6. Monitoring and alerts
| Alert | Condition | Goes to | Expected response | Runbook |
|---|---|---|---|---|
| | | [To be filled by the organization: on-call or SOC] | [To be filled by the organization: incident process] | |

## 7. Validation (Test stage)
| ID | Check | How | Automated test | Result | Date |
|---|---|---|---|---|---|
| LV-01 | Each LOG- event is written when triggered, with all the standard fields | Trigger it in a test and capture the log | [test name] | | |
| LV-02 | Timestamps are UTC ISO 8601 | Parse captured entries | [test name] | | |
| LV-03 | No secret leaks: a canary password, token and key used in tests never appear in any log | Search all test logs for the canary values | [test name] | | |
| LV-04 | Log injection is escaped: input containing CR, LF and fake JSON stays inside one entry | Send crafted input, check the entry count and content | [test name] | | |
| LV-05 | An unexpected error logs the detail once on the server, and the user sees only the plain message | Force an error in a test route | [test name] | | |
| LV-06 | Refused requests (authorisation, host, origin, rate limit) are logged | Trigger each refusal | [test name] | | |
| LV-07 | DEBUG level is off in the production configuration | Check the config or start-up log | [test name] | | |
| LV-08 | Logs reach the central store from the deployed environment | Send a marker event and find it there | Manual at Deploy | | |
| LV-09 | Each alert fires and reaches a person | Trigger the condition in test | Manual at Deploy | | |
| LV-10 | The penetration test attacks appear in the logs | Compare the pen test record with the logs | Manual at Test | | |
| LV-11 | Retention and deletion work as configured | Check the store settings and the deletion job | Manual, then each review | | |

## 8. Change log
| Version | Date | Change | By |
|---|---|---|---|
~~~~

## Done when

- [ ] Every requirement that needs logging, and every Repudiation threat, has a LOG- event in the catalogue.
- [ ] Every company placeholder for retention, access, destinations and alerts is filled in, or has an owner.
- [ ] Validation checks LV-01 to LV-07 are automated tests that run in the project's test command and pass.
- [ ] LV-08 to LV-11 were checked at Test or Deploy, with the date and result recorded.
- [ ] The LV- results are linked from the traceability matrix (security_verification.md), and the logging items in gates G4 and G5 are ticked.

## Keeping it current

Add or change events when a feature, a role, a trust boundary or the threat model changes. Re-run the validation tests on every build; they're part of the test command. Review the alerts and retention every [To be filled by the organization: period].
