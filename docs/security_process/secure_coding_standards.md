# 2. Secure coding standards

These are the rules every change must follow, whether a person or an AI coding agent wrote it. Each rule is enforced by a tool wherever possible; a review checklist covers the rest.

## At a glance

| | |
|---|---|
| **Main stage** | Plan (choose and agree), Build (follow on every change) |
| **Also used in** | Test (the SAST and lint gate); Maintain (rules added after findings and incidents) |
| **Owner** | [To be filled by the organization: role, usually the tech lead with the security champion] |
| **Approver** | [To be filled by the organization: role] |
| **Deliverables** | `docs/security/secure_coding_standards.md`, linter and SAST configuration in the repository, the review checklist |
| **Referenced from** | The project's AGENTS.md (every change), the plan's Build stage and the pull request template |

## Standards it draws on

| Source | What to take from it |
|---|---|
| OWASP Top 10 Proactive Controls | The positive practices to follow |
| OWASP Cheat Sheet Series | Detailed guidance per topic: injection, XSS, CSRF, passwords, logging, secrets |
| OWASP ASVS | The verification side of each rule |
| CWE Top 25 Most Dangerous Software Weaknesses | The weaknesses to rule out |
| NIST SSDF (SP 800-218) | PW.5: follow secure coding practices. PW.7: review and analyse code. PW.8: test executable code. PW.9: secure default settings. |
| ISO/IEC 27001:2022 Annex A 8.28 | Secure coding |
| SEI CERT coding standards | For C, C++ and Java projects |
| Company secure development policy | [To be filled by the organization: reference] |

## How to do it

1. **Adopt the general rules** in the template. Keep, change or mark each rule "N/A" with a reason.
2. **Add the rules for each language** the project uses, using the tool table below.
3. **Automate.** For each rule, record how it's checked: type check, linter, SAST, test or review. Turn on every automatic check in the project's test command, so a breach fails the build.
4. **Put the review checklist** in the pull request template, or in the AGENTS.md instructions for AI review.
5. **Tell AI coding agents.** The project's AGENTS.md points to this document. Agents follow the same rules, and their changes go through the same checks and review.
6. **Handle exceptions** through the exceptions table. Never switch a check off silently.

## Tools by language (examples)

Pick the tools the company has approved: [To be filled by the organization: approved tool list].

| Language | Linter with security rules | SAST | Other |
|---|---|---|---|
| Python | Ruff with the `S` (flake8-bandit) rules | Bandit, Semgrep, CodeQL | mypy or pyright for type checks |
| JavaScript and TypeScript | ESLint with a security plugin | Semgrep, CodeQL | TypeScript `strict` mode |
| Java and Kotlin | SpotBugs with Find Security Bugs | Semgrep, CodeQL | |
| C# | .NET analyzers (security rules) | Semgrep, CodeQL | |
| Go | `go vet`, staticcheck | gosec, Semgrep, CodeQL | `govulncheck` |
| Infrastructure as code | | Checkov, Trivy config scan | |

## Template

~~~~markdown
# Secure coding standards: [Project: name]

| Version | Date | Owner | Approved by |
|---|---|---|---|
| [Version] | [Date] | [Owner] | [To be filled by the organization] |

Languages and frameworks: [Project: list]
Company secure development policy: [To be filled by the organization: reference]

Checked by: TC = type check, LN = linter, SA = SAST, TS = test, RV = review, PT = penetration test; "Secret scan" and "SCA scan" are the scans in sca_and_secrets_scanning.md.

## 1. General rules

### 1.1 Input validation
| ID | Rule | Why | Checked by |
|---|---|---|---|
| SCS-001 | Validate every input on the server: type, length, format, range. Use an allow-list and schema validation ([Project: library]). | Client checks can be bypassed | TS, RV |
| SCS-002 | Reject invalid input with a clear message. Don't quietly "fix" it. | Silent fixes hide attacks and bugs | TS |
| SCS-003 | Treat everything from outside the process as untrusted: requests, files, headers, environment, other services and AI model output. | Trust boundaries | RV |

### 1.2 Injection and output encoding
| ID | Rule | Why | Checked by |
|---|---|---|---|
| SCS-010 | Use parameterised queries or a query builder. Never build SQL from strings that include input. | CWE-89 | SA, RV |
| SCS-011 | Never pass input to a shell, `eval`, `exec` or dynamic import. If a command is needed, use an argument list and an allow-list. | CWE-78, CWE-94 | LN, SA |
| SCS-012 | Let the framework encode output. Don't inject raw HTML (`innerHTML`, `dangerouslySetInnerHTML`, `|safe`) with data that could come from a user. | CWE-79 | LN, SA |
| SCS-013 | Build file paths from IDs, not names the user gives. Resolve the path and check it stays inside the allowed folder. | CWE-22 | SA, TS |
| SCS-014 | When the server fetches URLs, use an allow-list of hosts and block internal addresses. | CWE-918 (SSRF) | RV, TS |

### 1.3 Authentication and sessions
| ID | Rule | Why | Checked by |
|---|---|---|---|
| SCS-020 | Use the company identity provider or a proven library. Don't write your own password storage or token format. | Home-made auth breaks | RV |
| SCS-021 | If passwords must be stored, hash them with [To be filled by the organization: approved algorithm, for example Argon2id]. | CWE-916 | RV |
| SCS-022 | Session cookies are Secure, HttpOnly and SameSite. A new session ID is issued at sign-in. | Session fixation and theft | TS |

### 1.4 Access control
| ID | Rule | Why | Checked by |
|---|---|---|---|
| SCS-030 | Deny by default. Check permission on the server for every request and every record. | CWE-862, CWE-639 | TS, RV |
| SCS-031 | Never trust a role, ID or price sent by the client. Look it up on the server. | Mass assignment, tampering | TS, RV |
| SCS-032 | Accept only the fields a request is meant to change (explicit input schema). | CWE-915 | TS |

### 1.5 Secrets and configuration
| ID | Rule | Why | Checked by |
|---|---|---|---|
| SCS-040 | No secrets in code, tests, sample files, comments or commit messages. Read them from the environment or [To be filled by the organization: secret store]. | CWE-798 | Secret scan |
| SCS-041 | `.env` and local secret files are in `.gitignore`. Share a `.env.example` with names only. | Accidental commits | RV, secret scan |
| SCS-042 | Settings are validated at start-up, and the app refuses to start with an unsafe value. | Misconfiguration fails quietly otherwise | TS |
| SCS-043 | Secure defaults: debug off, strict allow-lists, minimum permissions. | NIST SSDF PW.9 | RV |

### 1.6 Cryptography
| ID | Rule | Why | Checked by |
|---|---|---|---|
| SCS-050 | Use the standard library or a vetted crypto library. Never invent an algorithm or protocol. | Home-made crypto fails | RV |
| SCS-051 | Use only [To be filled by the organization: approved algorithms and key sizes, from the cryptography policy]. | ISO 8.24 | SA |
| SCS-052 | Use a cryptographically secure random generator for tokens and IDs that must not be guessed. | CWE-330 | LN, SA |

### 1.7 Errors and logging
| ID | Rule | Why | Checked by |
|---|---|---|---|
| SCS-060 | Catch unexpected errors at one place. Return a plain message with no stack trace, and log the detail on the server. | CWE-209 | TS |
| SCS-061 | Fail closed: if a security check errors, refuse the request. | Fail-safe defaults | TS, RV |
| SCS-062 | Log the events in logging_requirements.md, in structured form. Escape untrusted values. | CWE-117 | TS |
| SCS-063 | Never log passwords, tokens, keys, session IDs or [To be filled by the organization: data classes]. | CWE-532 | TS, RV |

### 1.8 Data protection
| ID | Rule | Why | Checked by |
|---|---|---|---|
| SCS-070 | Keep sensitive data out of URLs and query strings. | URLs end up in logs and history | RV |
| SCS-071 | Return only the fields the caller needs. No full database rows by default. | Excessive data exposure | TS, RV |
| SCS-072 | Transactions roll back fully on error, so no half-saved records are left. | Integrity | TS |

### 1.9 Web front end
| ID | Rule | Why | Checked by |
|---|---|---|---|
| SCS-080 | Set a Content Security Policy with no inline scripts. | XSS impact | TS, PT |
| SCS-081 | CORS uses an explicit allow-list of origins: never `*` together with credentials, and never reflected. | Cross-origin data theft | TS |
| SCS-082 | State-changing requests are protected against CSRF: a token, or an Origin check against an allow-list. | CSRF | TS |
| SCS-083 | No secrets in front-end code or bundles. Everything sent to the browser is public. | Exposure | Secret scan |

### 1.10 APIs and resources
| ID | Rule | Why | Checked by |
|---|---|---|---|
| SCS-090 | Limit request size, page size, numeric ranges and run time. | Resource exhaustion | TS |
| SCS-091 | Set timeouts on every outgoing call. | Hanging resources | RV |
| SCS-092 | Use consistent error responses with a stable format. Don't leak whether a hidden record exists. | Enumeration | TS |

### 1.11 Dependencies
| ID | Rule | Why | Checked by |
|---|---|---|---|
| SCS-100 | Add a dependency only from [To be filled by the organization: approved registries], and record why it's needed. | Supply chain | RV |
| SCS-101 | Commit lock files. Install with the locked versions in CI. | Reproducible builds | RV |
| SCS-102 | Check a new dependency's maintenance, licence and known vulnerabilities before adding it. | Supply chain | SCA scan |

### 1.12 AI-generated code and AI agents
| ID | Rule | Why | Checked by |
|---|---|---|---|
| SCS-110 | AI-generated code follows every rule here, passes the same checks, and is reviewed by a person before merge. | Same risk as any code | RV |
| SCS-111 | Never paste secrets, real personal data or [To be filled by the organization: data classes] into AI prompts. | Data leakage | RV |
| SCS-112 | AI agents get the least access they need, with no production credentials and no access to secret folders. | Least privilege | RV |
| SCS-113 | Check every package an AI suggests: it may not exist, or may be a look-alike. | Package hallucination and typosquatting | SCA scan, RV |

### 1.13 Tests
| ID | Rule | Why | Checked by |
|---|---|---|---|
| SCS-120 | Each security control has a test that fails if the control is removed. | Controls get lost in refactors | TS |
| SCS-121 | Bug fixes for security issues come with a test that reproduces the issue. | Regression | TS |

## 2. Language-specific rules
| Language | Tooling (linter, SAST, type check) | Extra rules |
|---|---|---|
| [Project] | [Project] | [Project] |

## 3. How the checks run
| Check | Command | Runs in | Fails the build? |
|---|---|---|---|
| Type check | [Project] | Pre-commit, test command, CI | Yes |
| Linter with security rules | [Project] | Pre-commit, test command, CI | Yes |
| SAST | [Project] | CI on each pull request | Yes, at [To be filled by the organization: severity] |

## 4. Code review checklist
- [ ] Input validated on the server; output encoded by the framework.
- [ ] No string-built queries or shell commands containing input.
- [ ] Permission checked on the server for the action and the record.
- [ ] No secrets or personal data in code, tests, logs or error messages.
- [ ] Unexpected errors give a plain message; detail is logged on the server.
- [ ] New settings are validated at start-up, with safe defaults.
- [ ] New dependencies are approved, pinned and scanned.
- [ ] Security tests added or updated.
- [ ] Design documents and the threat model updated if the structure, data or trust boundaries changed.

## 5. Exceptions
| Rule | Where (file or line) | Reason | Compensating control | Approved by | Expires |
|---|---|---|---|---|---|
| | | | | [To be filled by the organization] | |

## 6. Change log
| Version | Date | Change | By |
|---|---|---|---|
~~~~

## Done when

- [ ] Every general rule is kept, changed or marked "N/A" with a reason.
- [ ] The language-specific rules and tools are filled in.
- [ ] The automatic checks run in the project's test command and in CI, and fail the build on a breach.
- [ ] The review checklist is in the pull request template, and AGENTS.md points to this document.

## Keeping it current

Add a rule whenever:
- a penetration test, scan or incident finds a kind of flaw the rules didn't cover;
- the company changes its policy;
- the project adopts a new language or framework.
