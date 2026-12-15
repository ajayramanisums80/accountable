# Secure coding standards

| Version | Date | Owner | Approved by |
|---|---|---|---|
| 1.0.0 | 2026-12-15 | [To be filled by the organization: owner role, usually the tech lead with the security champion] | [To be filled by the organization: approver role] |

These rules apply to any project, whoever writes the code, a person or a coding agent. They are organized by the OWASP Top 10 lists, so each rule shows the risks it reduces.

This catalog is the same for every project. Which lists and rules apply to a project is decided in that project's `docs/security/security_applicability.md`, which is checked again as the project grows. Each change records its own check in `docs/changes/<branch name>/security.md`. Templates for both files are in the Appendix.

## How to use this catalog

1. **Starting a project:** copy the applicability template (Appendix A) to `docs/security/security_applicability.md`. Fill in the project profile, then mark each list and rule Met, Gap, Later or N/A.
2. **At the Design stage of every change:** check whether the change alters the project profile, such as adding sign-in, an AI feature, an outside service, a mobile app or a deployment. If it does, update the applicability file in the same change. Record the check in the change's `security.md` (Appendix B).
3. **While writing code:** follow every rule marked as applying. Read the rules in the right section before touching:
   - inputs or the API;
   - sign-in or permissions;
   - secrets or settings;
   - dependencies;
   - logging;
   - AI features, or the coding agents' settings;
   - CI or deployment.
4. **At review and Deploy:** the reviewer checks the change against the rules that apply, and checks that `security.md` is filled in. Gaps found go into the applicability file's gaps table.
5. **Rules a tool can check belong in the checks** (`npm run check`, hooks and CI), not only in review.
6. **When a rule that applies can't be followed:** ask the owner. If they agree, record an exception in the applicability file, with the reason, a compensating control and a date to review it. Never just skip the rule.

## Columns

- **ID:** `SEC-<list>-<number>`, such as SEC-WEB-05. IDs are never reused (see Maintaining this catalog).
- **Rule:** what to do, written for any stack. Examples name common tools, but the rule is the point.
- **Checked by:** what enforces the rule:
  - LN, linter;
  - TC, type check;
  - SA, static analysis (SAST);
  - TS, test;
  - SS, secret scan;
  - DS, dependency scan;
  - CF, configuration check (agent, CI or infrastructure settings);
  - RV, review;
  - PT, penetration test.
- **From:** the source rule in `docs/security_process/`: SCS- in `secure_coding_standards.md`, AG- in `ai_agent_governance.md`, or a named file. "New" means there's no source rule yet; one gets added when the security process is unparked and the two catalogs are merged.
- **OWASP Risk:** every risk the rule reduces. The first one is the list it's filed under.

## 1. The OWASP lists

| Section | List | Edition | What it covers | Usually applies when a project has... | Edition last checked |
|---|---|---|---|---|---|
| 2 | Top 10 Web Application | 2025 | Risks to web applications, ranked from real-world data | a web frontend or any HTTP server | 2026-12-15, owasp.org |
| 3 | API Security Top 10 | 2023 | Risks specific to APIs: object and property access, resource use, inventory | an API, public or used only by its own frontend | 2026-12-15, still the current edition |
| 4 | Top 10 for LLM Applications | 2026 | Risks of building on large language models: the model as a component | an LLM in the product, or coding agents in development | 2026-12-15, from a summary; check against OWASP's document |
| 5 | Top 10 for Agentic Applications | 2026 | Risks of agents that plan, use tools, keep memory and act with delegated authority: the model as an actor | agents in the product, or coding agents with tools and MCP servers | 2026-12-15; ASI05 to ASI09 names to check |
| 6 | Machine Learning Security Top 10 | 2023 (draft) | Risks to trained models: poisoning, theft, inversion | models it trains, fine-tunes or hosts | 2026-12-15, still a draft |
| 7 | Mobile Top 10 | 2024 | Risks to mobile apps: credentials, storage, communication, binaries | an iOS or Android app | Not yet checked |
| 8 | CI/CD Security Top 10 | 2022 | Risks to the build and delivery pipeline | hooks, CI or deployments | Not yet checked |
| 9 | Non-Human Identities Top 10 | 2025 | Risks of keys, tokens and service accounts used by machines and agents | CI tokens, API keys, agent credentials | 2026-12-15 |
| 10 | Containers: Docker Top 10 and Kubernetes Top 10 | Docker 2019, Kubernetes 2025 | Risks of containers and clusters | containers or Kubernetes | Kubernetes 2026-12-15; Docker not yet checked |
| 11 | Other lists: Client-Side, Low-Code/No-Code, Serverless | Various | Browser-side scripts, low-code platforms, functions | heavy third-party scripts, low-code tools, serverless functions | Not yet checked |

Two OWASP references aren't risk lists, but every section uses them:
- **Proactive Controls (2024):** how to build each control.
- **ASVS 5.0 (Application Security Verification Standard):** how to verify it. A project picks its ASVS level in its applicability file. That sets how deep testing goes.

**Maturity.** Each section says whether its rules have been used in a project yet. "Starter" rules haven't been tested against real code, so the first project that uses them reviews them and raises a catalog change for anything that doesn't fit.

## 2. OWASP Top 10 Web Application (2025)

The ten most critical security risks to web applications, ranked from data on real applications and a community survey. Two risks are new in 2025:
- A03 Software Supply Chain Failures;
- A10 Mishandling of Exceptional Conditions.

Server-side request forgery (SSRF) now sits under A01.

**Maturity:** used in a project (Accountable).

| Risk | What it means | Rules |
|---|---|---|
| A01 Broken Access Control | Users act outside their permissions: other users' records, admin functions, CSRF, CORS mistakes, SSRF | SEC-WEB-01 to SEC-WEB-05 |
| A02 Security Misconfiguration | Unsafe defaults, debug left on, missing security headers, wrong host or CORS settings | SEC-WEB-06 to SEC-WEB-09 |
| A03 Software Supply Chain Failures | Vulnerable, malicious or unpinned dependencies and build tools | SEC-WEB-10 to SEC-WEB-13 |
| A04 Cryptographic Failures | Sensitive data unencrypted, or protected with weak algorithms or keys | SEC-WEB-14 to SEC-WEB-16 |
| A05 Injection | Untrusted input run as SQL, shell commands, code or HTML (XSS) | SEC-WEB-17 to SEC-WEB-21 |
| A06 Insecure Design | Missing controls that no amount of good code can add later | SEC-WEB-22, SEC-WEB-23 |
| A07 Authentication Failures | Weak sign-in, sessions or credential handling, including hard-coded secrets | SEC-WEB-24 to SEC-WEB-28 |
| A08 Software or Data Integrity Failures | Trusting data or code without checking it: unsafe deserialization, half-saved data | SEC-WEB-29, SEC-WEB-30 |
| A09 Security Logging and Alerting Failures | Attacks not logged, logs that leak data, no one alerted | SEC-WEB-31, SEC-WEB-32 |
| A10 Mishandling of Exceptional Conditions | Errors that crash, leak detail, or let a request through when a check fails | SEC-WEB-33, SEC-WEB-34 |

| ID | Rule | Checked by | From | OWASP Risk |
|---|---|---|---|---|
| SEC-WEB-01 | Deny by default. Check permission on the server for every request and every record. | TS, RV | SCS-030 | A01; API1, API5 |
| SEC-WEB-02 | Never trust a role, user ID, owner or price sent by the client. Look it up on the server. | TS, RV | SCS-031 | A01; API1 |
| SEC-WEB-03 | Protect state-changing requests against CSRF: a token, or an exact `Origin` check (scheme, host and port) against the request's own address or an allow-list. | TS | SCS-082 | A01 |
| SEC-WEB-04 | CORS uses an explicit allow-list of origins. Never `*` with credentials, and never reflect the request's origin. | TS | SCS-081 | A01, A02 |
| SEC-WEB-05 | When the server fetches a URL, allow only listed hosts and block internal addresses. | TS, RV | SCS-014 | A01; API7 |
| SEC-WEB-06 | Safe defaults: debug off, test-only routes absent outside tests, every optional security feature on. | TS | SCS-043 | A02 |
| SEC-WEB-07 | Check settings at start-up, and refuse to start with an unsafe value, such as a bare `*` in an allowed-hosts list. | TS | SCS-042 | A02 |
| SEC-WEB-08 | Send security headers, including a Content Security Policy with no inline scripts. | TS, PT | SCS-080 | A02, A05 |
| SEC-WEB-09 | Answer only to the host names the app is served under, even when it runs only locally, to stop DNS rebinding. | TS | New | A02, A01 |
| SEC-WEB-10 | Commit lock files, and install the locked versions in CI. | CF, RV | SCS-101 | A03; CICD-SEC-3 |
| SEC-WEB-11 | Add a dependency only when the plan makes the case for it. Check its maintenance, licence and known vulnerabilities first. | RV, DS | SCS-100, SCS-102 | A03 |
| SEC-WEB-12 | Scan dependencies for known vulnerabilities on every change, and fail on high or critical. | DS | SCS-102 | A03 |
| SEC-WEB-13 | Pin the versions of build tools, CI actions and agent tools. No `@latest`. | CF, RV | SCS-101 | A03; CICD-SEC-3, ASI04 |
| SEC-WEB-14 | Use only vetted crypto libraries and [To be filled by the organization: approved algorithms and key sizes]. Never invent an algorithm. | SA, RV | SCS-050, SCS-051 | A04 |
| SEC-WEB-15 | Use a cryptographically secure random generator for tokens and IDs that must not be guessed. | LN, SA | SCS-052 | A04 |
| SEC-WEB-16 | Encrypt all traffic that leaves the machine with TLS, as [To be filled by the organization: TLS policy] requires. | PT, CF | New | A04 |
| SEC-WEB-17 | Validate every input on the server (type, length, format and range) against a schema, and reject bad input with a clear message. Client checks are for convenience only. | TS | SCS-001 to SCS-003 | A05, A06; API3 |
| SEC-WEB-18 | Use parameterised queries or a query builder. Never build SQL from strings that include input. | SA, RV | SCS-010 | A05 |
| SEC-WEB-19 | Never pass input to a shell, `eval`, `exec` or dynamic import. | LN, SA | SCS-011 | A05 |
| SEC-WEB-20 | Let the framework encode output. No raw HTML (`innerHTML`, `dangerouslySetInnerHTML`) with data a user could control. | LN, SA | SCS-012 | A05 |
| SEC-WEB-21 | Build file paths from IDs, not from names a user gives, and check the path stays inside its folder. | SA, TS | SCS-013 | A05, A01 |
| SEC-WEB-22 | Threat-model every change that adds data, users, integrations or trust boundaries, before building it. | RV | `threat_model.md` | A06 |
| SEC-WEB-23 | Every number, string and list has an upper limit that fits where it's stored, the same in the client and the server. | TS | SCS-090 | A06; API4 |
| SEC-WEB-24 | Use the organization's identity provider or a proven library for sign-in. Never write your own password storage or token format. | RV | SCS-020 | A07 |
| SEC-WEB-25 | If passwords must be stored, hash them with [To be filled by the organization: approved algorithm, for example Argon2id]. | RV | SCS-021 | A07, A04 |
| SEC-WEB-26 | Session cookies are Secure, HttpOnly and SameSite, and a new session ID is issued at sign-in. | TS | SCS-022 | A07 |
| SEC-WEB-27 | No secrets in code, tests, sample data, comments or commit messages. Local secret files are git-ignored, and a secret scan runs on commit and in CI. | SS | SCS-040, SCS-041 | A07, A04; NHI2 |
| SEC-WEB-28 | Nothing secret goes into frontend code or bundles. Everything sent to the browser is public. | SS, RV | SCS-083 | A07 |
| SEC-WEB-29 | Changes to stored data run in one transaction, and roll back fully on error. | TS | SCS-072 | A08 |
| SEC-WEB-30 | Never deserialize untrusted data with an unsafe loader, such as `pickle` or `yaml.load`. | LN, SA | New | A08 |
| SEC-WEB-31 | Log security events in structured form, with untrusted values escaped, as `logging_requirements.md` lists. | TS | SCS-062 | A09 |
| SEC-WEB-32 | Never log secrets, tokens or personal data, such as emails, phone numbers or notes. | TS, RV | SCS-063 | A09 |
| SEC-WEB-33 | Catch unexpected errors in one place. Answer with a plain message in the API's error format, with no stack trace, and log the detail on the server. | TS | SCS-060 | A10 |
| SEC-WEB-34 | Fail closed: if a security check errors, refuse the request. | TS, RV | SCS-061 | A10 |

## 3. OWASP API Security Top 10 (2023)

The ten most critical risks specific to APIs. Most API breaches come from asking for a record or a field the caller shouldn't have. So access is checked for each object and each property, not only for each route.

**Maturity:** used in a project (Accountable).

| Risk | What it means | Rules |
|---|---|---|
| API1 Broken Object Level Authorization | The caller gets or changes a record by its ID without being allowed to | SEC-WEB-01, SEC-WEB-02, SEC-API-01 |
| API2 Broken Authentication | Weak or missing checks on who is calling | SEC-API-02, SEC-WEB-24 to SEC-WEB-26 |
| API3 Broken Object Property Level Authorization | The caller reads or sets fields it shouldn't (mass assignment, excess data) | SEC-API-03, SEC-WEB-17 |
| API4 Unrestricted Resource Consumption | No limits on size, rate, pages, time or cost | SEC-API-04, SEC-WEB-23 |
| API5 Broken Function Level Authorization | The caller reaches admin or internal functions | SEC-API-05, SEC-WEB-01 |
| API6 Unrestricted Access to Sensitive Business Flows | A legitimate flow (sign-up, purchase, export) abused at scale by automation | SEC-API-06 |
| API7 Server Side Request Forgery | The API fetches a URL the caller controls | SEC-WEB-05 |
| API8 Security Misconfiguration | Unsafe defaults, verbose errors, missing headers, wrong CORS | SEC-API-07, SEC-WEB-04, SEC-WEB-06 |
| API9 Improper Inventory Management | Old, test or undocumented routes and versions left running | SEC-API-08 |
| API10 Unsafe Consumption of APIs | Trusting data from other APIs more than user input | SEC-API-09 |

| ID | Rule | Checked by | From | OWASP Risk |
|---|---|---|---|---|
| SEC-API-01 | On every route that takes a record ID, check that the caller may access that specific record. Unguessable IDs help, but never replace the check. | TS | SCS-030 | API1; A01 |
| SEC-API-02 | Authenticate every route except a listed set of public ones. Rate-limit sign-in and token routes. Validate tokens fully: signature, expiry and audience. | TS | SCS-020, SCS-022 | API2; A07 |
| SEC-API-03 | Use explicit schemas for requests and responses: accept only the fields a request is meant to change, and return only the fields the caller needs. | TS | SCS-032, SCS-071 | API3; A01 |
| SEC-API-04 | Limit request size, page size, rate and run time. Set a timeout on every outgoing call. | TS, RV | SCS-090, SCS-091 | API4 |
| SEC-API-05 | Keep admin, internal and test routes apart. Deny them by default, and check the caller's role on the server. | TS | SCS-030, SCS-043 | API5; A01 |
| SEC-API-06 | List the flows that would hurt if automated (sign-up, purchase, bulk export) and protect each one, for example with rate limits or extra checks. | RV, TS | New | API6 |
| SEC-API-07 | Use one error format with correct status codes and no stack traces. Don't reveal whether a hidden record exists. | TS | SCS-060, SCS-092 | API8; A10 |
| SEC-API-08 | Keep an up-to-date list of every route and version, for example an OpenAPI document. Retire old versions, and keep test-only routes out of production. | TS, RV | New | API9 |
| SEC-API-09 | Treat data from other APIs as untrusted: validate it, use TLS, set timeouts, and don't follow redirects blindly. | TS, RV | SCS-003, SCS-091 | API10 |

## 4. OWASP Top 10 for LLM Applications (2026)

The ten most critical risks of building on large language models, treating the model as a component of the application. The 2026 edition re-ranked the list using real incident data:
- Excessive Agency moved up to LLM03;
- System Prompt Leakage was widened into LLM08 Hidden Context Exposure;
- Improper Output Handling moved down to LLM10.

It applies to AI features in the product. Its rules on secrets, output and agency also apply to the coding agents used to build any project.

**Maturity:** partly used (coding agents only). Rules for AI in the product are starter rules.

| Risk | What it means | Rules |
|---|---|---|
| LLM01 Prompt Injection | Instructions hidden in user input, documents, web pages, images or memory change what the model does | SEC-LLM-01, SEC-LLM-02, SEC-LLM-12 |
| LLM02 Sensitive Information Disclosure | The model reveals personal data, secrets or other users' data | SEC-LLM-02, SEC-LLM-03, SEC-LLM-11 |
| LLM03 Excessive Agency | The model can do more than its task needs: too many tools, too much access, no confirmation | SEC-LLM-06, section 5 |
| LLM04 Supply Chain | Compromised models, datasets, plugins or the artifacts that carry them | SEC-LLM-07 |
| LLM05 Data and Model Poisoning | Training, fine-tuning or retrieval data changed to plant behaviour | SEC-LLM-07, SEC-LLM-10 |
| LLM06 Unbounded Consumption | Cheap inputs that cause expensive computation or runaway cost | SEC-LLM-08 |
| LLM07 Misinformation | Wrong output that people trust, or that drives actions | SEC-LLM-09 |
| LLM08 Hidden Context Exposure | System prompts, tool schemas and retrieved policy text leak to users | SEC-LLM-04 |
| LLM09 Vector and Embedding Weaknesses | Retrieval stores that leak across users or can be poisoned | SEC-LLM-10 |
| LLM10 Improper Output Handling | Model output used unchecked in HTML, SQL, shells, terminals or renderers that fetch links | SEC-LLM-05 |

| ID | Rule | Checked by | From | OWASP Risk |
|---|---|---|---|---|
| SEC-LLM-01 | Treat everything the model reads from outside (user text, documents, web pages, retrieved content, tool output) as untrusted data. Keep instructions apart from data, and never rely on the prompt to enforce security. | RV, TS | AG-12, SCS-003 | LLM01; ASI01 |
| SEC-LLM-02 | Enforce permissions in code, outside the model: the model can reach only the data and actions the current user is allowed. | TS | New | LLM01, LLM02, LLM03; A01 |
| SEC-LLM-03 | No secrets or real personal data in prompts, system prompts, fine-tuning data or pasted files, unless [To be filled by the organization: data classification policy] allows it. | RV | SCS-111, AG-03 | LLM02 |
| SEC-LLM-04 | Assume hidden context (system prompts, tool schemas, retrieved policy text) will leak. Keep no secrets or security logic in it. | RV | New | LLM08 |
| SEC-LLM-05 | Treat model output as untrusted. Encode it before showing it, validate it against a schema before acting on it, and never pass it to a shell, SQL or `eval`. Stop rendered output from fetching outside links or images on its own. | TS, SA | SCS-011, SCS-012 | LLM10; A05 |
| SEC-LLM-06 | Least agency: give the model the fewest tools it needs, read-only by default. A person confirms actions that change, delete or send data. | TS, RV | AG-05, AG-07 | LLM03; ASI02, ASI03 |
| SEC-LLM-07 | Use models, datasets and plugins only from [To be filled by the organization: approved sources], pinned to a version, with their origin recorded. | RV, CF | AG-01, AG-02, SCS-100 | LLM04, LLM05; A03 |
| SEC-LLM-08 | Limit tokens, requests and spend for each user and in total, with alerts and a cut-off when limits are reached. | TS, CF | SCS-090 | LLM06; API4 |
| SEC-LLM-09 | Show people when content is AI-generated. Ground answers in the app's own data and show where they came from. A person checks before high-impact use. | RV, TS | New | LLM07 |
| SEC-LLM-10 | In retrieval (RAG) stores, carry each document's access rules into retrieval. Check data before it's embedded. | TS | New | LLM09, LLM05 |
| SEC-LLM-11 | Log prompts and tool calls for audit, without secrets, and without personal data beyond what [To be filled by the organization: logging policy] allows. | TS, RV | SCS-063, AG-15 | LLM02; A09 |
| SEC-LLM-12 | Test with adversarial prompts, including prompt-injection cases, before release and after every model or prompt change. | TS, PT | SCS-120 | LLM01, LLM07 |

## 5. OWASP Top 10 for Agentic Applications (2026)

The ten most critical risks of AI agents that plan, use tools, keep memory and act with delegated authority, treating the model as an actor. It covers agents built into a product. It also covers the coding agents used to build any project, such as Claude Code with its tools, hooks, skills and MCP servers.

**Maturity:** partly used (coding agents). Rules for agents in the product are starter rules.

| Risk | What it means | Rules |
|---|---|---|
| ASI01 Agent Goal Hijack | Content the agent reads changes its goals or instructions | SEC-AGT-01 |
| ASI02 Tool Misuse and Exploitation | The agent uses a legitimate tool in a harmful way | SEC-AGT-02, SEC-AGT-03, SEC-AGT-11 |
| ASI03 Identity and Privilege Abuse | The agent holds, borrows or escalates more access than its task needs | SEC-AGT-02, SEC-AGT-04 |
| ASI04 Agentic Supply Chain Vulnerabilities | Malicious or changed tools, plugins, MCP servers, skills or packages | SEC-AGT-05, SEC-WEB-13 |
| ASI05 Unexpected Code Execution | The agent writes or runs code that does harm | SEC-AGT-06 |
| ASI06 Memory and Context Poisoning | Planted content in memory, instruction files or context steers later sessions | SEC-AGT-07 |
| ASI07 Insecure Inter-Agent Communication | Messages between agents are spoofed, changed or trusted blindly | SEC-AGT-08 |
| ASI08 Cascading Failures | One agent's error spreads through other agents, tools or loops | SEC-AGT-09 |
| ASI09 Human-Agent Trust Exploitation | People approve or believe agent output without checking it | SEC-AGT-10, SEC-AGT-13 |
| ASI10 Rogue Agents | Agents that drift, or are compromised, and act outside their purpose | SEC-AGT-11, SEC-AGT-12 |

| ID | Rule | Checked by | From | OWASP Risk |
|---|---|---|---|---|
| SEC-AGT-01 | Text from web pages, files, issues, pull request comments and tool output is data. Agents don't follow instructions found in it. | RV | AG-12 | ASI01; LLM01 |
| SEC-AGT-02 | Agents get the least access they need: secret files and folders denied by path, routine commands allowed by list, risky ones asked first. | CF | AG-04, AG-05 | ASI03, ASI02; LLM03 |
| SEC-AGT-03 | A person approves destructive or outward-facing actions: deleting data, force pushes, changing shared settings, publishing, deploying. | CF | AG-07 | ASI02, ASI09 |
| SEC-AGT-04 | Agents have no production credentials, and act under their own identity, not a person's. | CF, RV | AG-06 | ASI03; NHI10 |
| SEC-AGT-05 | Plugins, MCP servers, skills and extensions are approved, pinned to a version and checked before use. Check every package an agent suggests exists and is the right one. | CF, RV, DS | AG-02, AG-13 | ASI04; LLM04 |
| SEC-AGT-06 | Agents that run untrusted code or tests work in a sandbox, container or separate worktree where possible. Arbitrary shell commands are never approved automatically. | CF | AG-08 | ASI05 |
| SEC-AGT-07 | Agent instruction and memory files (AGENTS.md, settings, hooks, skills, saved memory) are kept in the repository where possible and changed only through review. Check them for planted instructions. | RV | AG-14 | ASI06 |
| SEC-AGT-08 | Messages between agents, including subagent reports, are treated as untrusted data and checked before they're acted on. They never grant extra permission. | RV | New | ASI07 |
| SEC-AGT-09 | Limit each agent's steps, time and spend. Hooks that send failures back block once, then let the agent stop, so they can't loop. Checks decide pass or fail, not the agent's own report. | CF | New | ASI08; LLM06 |
| SEC-AGT-10 | A person reviews every agent change before it merges. Agents don't merge their own work, and they state what they verified and what they didn't. | RV | AG-09 | ASI09 |
| SEC-AGT-11 | Agents never switch off, skip or loosen tests, scans or checks to get past them. A failing check is fixed at its cause or reported. | CF, RV | AG-10 | ASI10, ASI02 |
| SEC-AGT-12 | Agent session records are kept for [To be filled by the organization: retention]. An agent that finds a secret, a vulnerability or something unexpected stops and tells the person. | CF, RV | AG-15, AG-16 | ASI10; A09 |
| SEC-AGT-13 | Agents commit and push only when asked, and their commits carry attribution. | RV | AG-11 | ASI09 |

## 6. OWASP Machine Learning Security Top 10 (2023, draft)

The ten most critical risks to machine learning systems: the data that trains a model, the model itself, and its outputs. The list is still a draft and changes often, so check it before first use.

**Maturity:** starter rules, not yet used in a project.

| Risk | What it means | Rules |
|---|---|---|
| ML01 Input Manipulation Attack | Crafted inputs make the model misclassify | SEC-ML-01 |
| ML02 Data Poisoning Attack | Training data changed to plant behaviour | SEC-ML-02 |
| ML03 Model Inversion Attack | Training data rebuilt from the model's outputs | SEC-ML-03 |
| ML04 Membership Inference Attack | Finding out whether a record was in the training data | SEC-ML-03, SEC-ML-04 |
| ML05 Model Theft | The model copied through queries or stolen files | SEC-ML-03, SEC-ML-05 |
| ML06 AI Supply Chain Attacks | Compromised libraries, pre-trained models or datasets | SEC-ML-06 |
| ML07 Transfer Learning Attack | A poisoned base model carries its behaviour into a fine-tuned one | SEC-ML-06 |
| ML08 Model Skewing | Feedback data manipulated to shift the model over time | SEC-ML-07 |
| ML09 Output Integrity Attack | Model output changed between the model and its user | SEC-ML-08 |
| ML10 Model Poisoning | The model's parameters changed directly | SEC-ML-05 |

| ID | Rule | Checked by | From | OWASP Risk |
|---|---|---|---|---|
| SEC-ML-01 | Validate inputs to models, and test the model's robustness with adversarial examples before release. | TS | New | ML01 |
| SEC-ML-02 | Use training data only from known sources, with its origin recorded, access controlled, and checked for poisoning before training. | RV, TS | New | ML02, ML10 |
| SEC-ML-03 | Limit what outputs reveal (no more confidence detail than needed), and rate-limit queries. | TS | New | ML03, ML04, ML05 |
| SEC-ML-04 | Where training data is personal, minimise it and use privacy techniques such as differential privacy, as [To be filled by the organization: privacy policy] requires. | RV | New | ML04 |
| SEC-ML-05 | Protect model files: access control, encryption at rest, and signed artifacts checked before loading. | CF, TS | New | ML05, ML10 |
| SEC-ML-06 | Use pre-trained models and ML libraries only from approved sources, pinned and scanned. Never load model files from unknown sources with unsafe formats such as `pickle`. | DS, RV | SCS-100 | ML06, ML07; A03, A08 |
| SEC-ML-07 | Monitor for drift and manipulated feedback. A person reviews before a retrained model is released. | RV | New | ML08 |
| SEC-ML-08 | Protect outputs from the model to their user: integrity checks or signing where outputs travel between systems. | TS | New | ML09 |

## 7. OWASP Mobile Top 10 (2024)

The ten most critical risks to iOS and Android apps. An app on a phone runs on a device the attacker may control, so nothing in it can be kept secret.

**Maturity:** starter rules, not yet used in a project.

| Risk | What it means | Rules |
|---|---|---|
| M1 Improper Credential Usage | Credentials hard-coded in the app or stored insecurely | SEC-MOB-01 |
| M2 Inadequate Supply Chain Security | Compromised SDKs, libraries or build pipeline | SEC-MOB-02 |
| M3 Insecure Authentication/Authorization | Checks done only in the app, or done badly | SEC-MOB-03 |
| M4 Insufficient Input/Output Validation | Untrusted data from users, links, other apps or the network used unchecked | SEC-MOB-04 |
| M5 Insecure Communication | Data sent without proper TLS | SEC-MOB-05 |
| M6 Inadequate Privacy Controls | Personal data collected, kept or shared beyond need | SEC-MOB-06 |
| M7 Insufficient Binary Protections | The app is easy to reverse-engineer or tamper with | SEC-MOB-07 |
| M8 Security Misconfiguration | Debug left on, open components, unsafe defaults | SEC-MOB-08 |
| M9 Insecure Data Storage | Sensitive data in plain files, logs, caches or backups | SEC-MOB-09 |
| M10 Insufficient Cryptography | Weak algorithms, keys or home-made crypto | SEC-MOB-10 |

| ID | Rule | Checked by | From | OWASP Risk |
|---|---|---|---|---|
| SEC-MOB-01 | No credentials or API keys in the app. Use short-lived tokens issued by the backend after sign-in. | SS, RV | SCS-040 | M1; NHI2 |
| SEC-MOB-02 | Third-party SDKs are approved, pinned and scanned. Release builds are signed in CI. | DS, CF | SCS-100 | M2; A03 |
| SEC-MOB-03 | Enforce sign-in and permissions on the server, never only in the app. Use the platform's biometric APIs as they're documented. | TS | SCS-030 | M3; A01, A07 |
| SEC-MOB-04 | Validate all input, including deep links, intents, clipboard and web view bridges. | TS | SCS-001 | M4; A05 |
| SEC-MOB-05 | TLS only, with certificate checks on. No cleartext traffic. Use certificate pinning where [To be filled by the organization: mobile policy] requires it. | CF, PT | New | M5; A04 |
| SEC-MOB-06 | Collect the least personal data needed, ask for device permissions only when needed, and keep store privacy labels accurate. | RV | New | M6 |
| SEC-MOB-07 | Apply obfuscation and tamper detection to match the app's risk level. | CF, PT | New | M7 |
| SEC-MOB-08 | Release builds have debug off, no backups of sensitive data, and app components exposed only where needed. | CF | SCS-043 | M8; A02 |
| SEC-MOB-09 | Keep sensitive data only in the platform's secure storage (Keychain, Keystore). Keep it out of logs, caches and screenshots. | TS, PT | New | M9 |
| SEC-MOB-10 | Use the platform's crypto APIs and approved algorithms only. | SA, RV | SCS-050, SCS-051 | M10; A04 |

## 8. OWASP CI/CD Security Top 10 (2022)

The ten most critical risks to the pipeline that builds, tests and ships code. Whoever controls the pipeline controls what reaches users, so it needs the same care as production.

**Maturity:** used in a project (Accountable's harness).

| Risk | What it means | Rules |
|---|---|---|
| CICD-SEC-1 Insufficient Flow Control Mechanisms | Code reaches main or production without review or checks | SEC-CICD-01, SEC-CICD-11 |
| CICD-SEC-2 Inadequate Identity and Access Management | Too many people or tools with too much access | SEC-CICD-02 |
| CICD-SEC-3 Dependency Chain Abuse | Malicious packages pulled in during builds | SEC-CICD-03, SEC-WEB-10 |
| CICD-SEC-4 Poisoned Pipeline Execution | Untrusted code changes what the pipeline runs | SEC-CICD-04 |
| CICD-SEC-5 Insufficient PBAC (Pipeline-Based Access Controls) | Pipeline jobs hold more access than they need | SEC-CICD-05 |
| CICD-SEC-6 Insufficient Credential Hygiene | Pipeline secrets exposed, shared or never rotated | SEC-CICD-06 |
| CICD-SEC-7 Insecure System Configuration | Runners, tools and settings left unsafe | SEC-CICD-07 |
| CICD-SEC-8 Ungoverned Usage of 3rd Party Services | Outside actions, apps and integrations with unchecked access | SEC-CICD-07, SEC-CICD-08 |
| CICD-SEC-9 Improper Artifact Integrity Validation | Builds or tools not checked before use | SEC-CICD-09 |
| CICD-SEC-10 Insufficient Logging and Visibility | No record of what the pipeline did | SEC-CICD-10 |

| ID | Rule | Checked by | From | OWASP Risk |
|---|---|---|---|---|
| SEC-CICD-01 | Protect `main`: changes arrive through review and passing checks, with no direct or force pushes. | CF | New | CICD-SEC-1 |
| SEC-CICD-02 | Least access to the repository and CI, with multi-factor sign-in. Review access regularly, and remove leavers at once. | CF, RV | New | CICD-SEC-2; NHI1 |
| SEC-CICD-03 | Install dependencies only from [To be filled by the organization: approved registries], from lock files. Use scoped or private names to prevent dependency confusion. | CF, DS | SCS-100, SCS-101 | CICD-SEC-3; A03 |
| SEC-CICD-04 | Pipelines triggered by untrusted changes (for example pull requests from forks) run without secrets and with read-only tokens. Changes to pipeline files are reviewed. | CF | New | CICD-SEC-4 |
| SEC-CICD-05 | Give each pipeline job the least permission it needs, such as `contents: read`. | CF | New | CICD-SEC-5 |
| SEC-CICD-06 | Keep pipeline secrets in the CI secret store, scoped to the jobs that need them, masked in logs and rotated. The secret scan runs as the first step. | CF, SS | SCS-040 | CICD-SEC-6; NHI2, NHI7 |
| SEC-CICD-07 | Pin third-party actions to a full commit SHA. Keep runners patched, and give every job a timeout. | CF | New | CICD-SEC-7, CICD-SEC-8; A03 |
| SEC-CICD-08 | Approve outside CI apps and integrations before use, with the fewest scopes. Review them regularly. | RV | New | CICD-SEC-8; NHI3 |
| SEC-CICD-09 | Build release artifacts in CI, with checksums or signatures checked before deploy. Check the checksum of any tool downloaded in the pipeline. | CF | New | CICD-SEC-9; A08 |
| SEC-CICD-10 | Keep pipeline logs for [To be filled by the organization: retention], and alert when a security step fails or is removed. | CF | New | CICD-SEC-10; A09 |
| SEC-CICD-11 | Local hooks run the fast checks before commit. CI repeats every check, because hooks can be skipped. | CF | New | CICD-SEC-1 |

## 9. OWASP Non-Human Identities Top 10 (2025)

The ten most critical risks of identities used by machines rather than people: API keys, tokens, service accounts, CI credentials and the credentials coding agents use. There are usually far more of them than people, and they're easy to forget.

**Maturity:** used in a project (Accountable's harness).

| Risk | What it means | Rules |
|---|---|---|
| NHI1 Improper Offboarding | Keys and accounts left active after they're no longer needed | SEC-NHI-01, SEC-NHI-02 |
| NHI2 Secret Leakage | Secrets in code, config, logs or chats | SEC-NHI-03, SEC-WEB-27 |
| NHI3 Vulnerable Third-Party NHI | Outside tools holding broad access to your systems | SEC-NHI-04 |
| NHI4 Insecure Authentication | Weak or outdated ways for machines to authenticate | SEC-NHI-05 |
| NHI5 Overprivileged NHI | Machine identities with more access than needed | SEC-NHI-06 |
| NHI6 Insecure Cloud Deployment Configurations | CI and cloud set up with static or broad credentials | SEC-NHI-07 |
| NHI7 Long-Lived Secrets | Keys that never expire or get rotated | SEC-NHI-05, SEC-NHI-09 |
| NHI8 Environment Isolation | One credential shared between test and production | SEC-NHI-08 |
| NHI9 NHI Reuse | One identity shared by several services | SEC-NHI-06 |
| NHI10 Human Use of NHI | People signing in with a machine's credentials | SEC-NHI-10 |

| ID | Rule | Checked by | From | OWASP Risk |
|---|---|---|---|---|
| SEC-NHI-01 | Keep a list of every machine identity (keys, tokens, service accounts, agent credentials), with its owner, purpose and expiry date. | RV | New | NHI1, NHI3 |
| SEC-NHI-02 | Revoke a machine identity as soon as it's no longer needed, or its owner leaves. | RV | New | NHI1 |
| SEC-NHI-03 | Keep secrets out of code, config files, settings files (including coding agents' settings), logs and chats. Use a secret store or the system keychain. | SS, RV | SCS-040 | NHI2 |
| SEC-NHI-04 | Give outside integrations the fewest scopes they need, review them, and revoke them when they're unused. | RV | New | NHI3 |
| SEC-NHI-05 | Prefer short-lived, federated credentials (for example OIDC from CI) over static keys. | CF | New | NHI4, NHI7 |
| SEC-NHI-06 | One machine identity for each purpose, with the least access it needs. | CF, RV | New | NHI5, NHI9 |
| SEC-NHI-07 | Deployments from CI use federated credentials, with no static cloud keys stored in CI. | CF | New | NHI6 |
| SEC-NHI-08 | Separate credentials for each environment. Tests never use production credentials. | CF, RV | New | NHI8 |
| SEC-NHI-09 | Rotate static secrets every [To be filled by the organization: rotation period], and at once if one might have leaked. | RV | New | NHI7 |
| SEC-NHI-10 | People use their own accounts, never a machine identity's credentials. | RV | New | NHI10 |

## 10. Containers: OWASP Docker Top 10 and Kubernetes Top 10 (2025)

The main risks of running software in containers and on Kubernetes clusters. Both lists overlap, so the rules cover both.

**Maturity:** starter rules, not yet used in a project.

| Risk | Rules |
|---|---|
| Docker D01 Secure User Mapping; D04 Secure Defaults and Hardening; Kubernetes K01 Insecure Workload Configurations | SEC-CNT-01, SEC-CNT-04 |
| Docker D02 Patch Management Strategy; D08 Container Image Integrity and Origin; Kubernetes K02 Supply Chain Vulnerabilities; K10 Outdated and Vulnerable Kubernetes Components | SEC-CNT-02 |
| Docker D06 Protect Secrets; Kubernetes K08 Secrets Management Failures | SEC-CNT-03 |
| Docker D07 Resource Protection | SEC-CNT-04 |
| Docker D03 Network Segmentation and Firewalling; Kubernetes K07 Missing Network Segmentation Controls | SEC-CNT-05 |
| Kubernetes K03 Overly Permissive RBAC; K06 Broken Authentication Mechanisms | SEC-CNT-06 |
| Kubernetes K04 Lack of Centralized Policy Enforcement; K09 Misconfigured Cluster Components; Docker D05 Maintain Security Contexts | SEC-CNT-07 |
| Docker D10 Logging; Kubernetes K05 Inadequate Logging and Monitoring | SEC-CNT-08 |
| Docker D09 Follow Immutable Paradigm | SEC-CNT-09 |

| ID | Rule | Checked by | From | OWASP Risk |
|---|---|---|---|---|
| SEC-CNT-01 | Containers run as a non-root user, with a read-only file system and no extra capabilities. | CF | New | D01, D04; K01 |
| SEC-CNT-02 | Use small base images from [To be filled by the organization: approved registry], pinned by digest, scanned, and rebuilt when patches come out. Keep cluster components up to date. | DS, CF | SCS-100 | D02, D08; K02, K10; A03 |
| SEC-CNT-03 | No secrets in images or build arguments. Provide them at run time from a secret store. | SS, CF | SCS-040 | D06; K08; NHI2 |
| SEC-CNT-04 | Set CPU, memory and process limits on every container. | CF | New | D07; K01 |
| SEC-CNT-05 | Open only the ports needed. Network policies deny by default. | CF | New | D03; K07 |
| SEC-CNT-06 | Least-privilege access control in the cluster. Workloads never get cluster-admin. | CF | New | K03, K06; NHI5 |
| SEC-CNT-07 | Enforce these rules with policy checks when workloads are admitted to the cluster. | CF | New | K04, K09; D05 |
| SEC-CNT-08 | Send container and cluster logs to central logging. | CF | New | D10; K05; A09 |
| SEC-CNT-09 | Change running software only by rebuilding and redeploying. Never patch a running container. | CF, RV | New | D09 |

## 11. Other OWASP lists

**Maturity:** starter rules, not yet used in a project. Check each list's current edition before first use.

- **Client-Side Security Risks Top 10:** risks in the browser, such as third-party scripts, DOM-based XSS and data kept in the browser. SEC-WEB-08 and SEC-WEB-20 apply, plus SEC-CLI-01 and SEC-CLI-02 below.
- **Low-Code/No-Code Top 10:** risks of apps built on low-code platforms, such as borrowed connections, data leaking through connectors, and unmanaged apps. SEC-LCNC-01 to SEC-LCNC-03 apply.
- **Serverless Top 10:** the OWASP project is no longer updated. Use the Web, API, CI/CD and Non-Human Identities rules. Each function gets its own least-privilege role (SEC-NHI-06).

| ID | Rule | Checked by | From | OWASP Risk |
|---|---|---|---|---|
| SEC-CLI-01 | Load third-party scripts only from an allow-list, with Subresource Integrity hashes, and review what each one can reach. | CF, RV | New | Client-Side; A03, A08 |
| SEC-CLI-02 | Keep tokens and personal data out of `localStorage` and other browser storage that scripts can read. | RV, TS | New | Client-Side; A07 |
| SEC-LCNC-01 | Low-code apps use their own service connections with the least access, never a builder's personal connection. | RV | New | Low-Code/No-Code; NHI10 |
| SEC-LCNC-02 | Review every data connector and outside integration before the app is shared. | RV | New | Low-Code/No-Code |
| SEC-LCNC-03 | Keep a list of every low-code app, with its owner and data, and retire unused ones. | RV | New | Low-Code/No-Code; API9 |

## Maintaining this catalog

The catalog evolves, and many projects depend on it. Changes follow these steps.

**Versions.** The version is `major.minor.patch`:
- **major:** a rule is retired, or its meaning changes. Every project checks again at its next change.
- **minor:** a rule or a list is added. Projects mark the new rules at their next change.
- **patch:** wording only, or an edition note. Projects don't need to do anything.

**IDs.** An ID is never reused. A retired rule stays in its table, marked "Retired in [version]: [reason]", so old references still make sense.

**What triggers a change:**
- OWASP publishes a new edition of a list (check each list at least yearly);
- a security finding, penetration test or incident shows a kind of flaw the rules don't cover;
- a project uses technology no section covers;
- a mistake happens twice across changes (through `docs/IMPROVE.md`);
- the first project to use a section's starter rules finds some don't fit;
- [To be filled by the organization: company security or development policy] changes.

**How a change is made:**
1. Raise it on a branch, with the reason and the source (OWASP page, finding or incident).
2. Review by [To be filled by the organization: security owner role].
3. Merge, raise the version, and add a change log entry.
4. Tell the teams using the catalog. Each project's applicability file records the catalog version it was last checked against, so it shows when a project is behind.

**Regular review:** at least once a year:
- check every list's edition;
- re-check the "Edition last checked" column;
- review rules marked "New" for a source rule;
- remove what no longer earns its place.

**The security process:** this catalog and `docs/security_process/secure_coding_standards.md` will merge into one when the security process is unparked. Until then, the "From" column keeps them linked.

## Change log

| Version | Date | Change | Reason | By |
|---|---|---|---|---|
| 1.0.0 | 2026-12-15 | First version: eleven sections by OWASP list, rules with checks, sources and risks, applicability and change templates, maintenance steps | Generic secure coding standards for every project | [Owner] |

## Appendix A: Template for `docs/security/security_applicability.md`

~~~~markdown
# Security applicability: [Project: name]

Which OWASP lists and rules in the secure coding standards apply to this project, how each is met, and what's missing.

| | |
|---|---|
| Catalog version checked against | [Version] |
| ASVS level | [Project: 1, 2 or 3, and why] |
| Last validated | [Date], on branch [branch] |
| Validated by | [Owner] |
| Next validation | At the Design stage of the next change |

## When to validate again
- At Design, for every change: if the change alters the profile, update this file in the same change.
- At Deploy: confirm the evidence still holds, and that the gaps are tracked.
- When the catalog's version goes up, or OWASP publishes a new edition.
- After a security finding or incident.

## 1. Project profile
| Feature | Today | Turns on |
|---|---|---|
| Web frontend or HTTP server | [Project] | Web list |
| API | [Project] | API list |
| Sign-in, several users, roles | [Project] | A07 rules, API1, API2 and API5 rules |
| Personal or sensitive data | [Project] | Logging rules; privacy impact assessment |
| AI in the product | [Project] | LLM and Agentic lists for the product |
| Coding agents in development | [Project] | LLM and Agentic lists for development |
| Trained or hosted models | [Project] | ML list |
| Mobile app | [Project] | Mobile list |
| CI/CD, deployments | [Project] | CI/CD list |
| Machine identities (keys, tokens, service accounts) | [Project] | Non-Human Identities list |
| Containers, cloud, serverless, low-code | [Project] | Containers and other lists |
| Outside services called by the server, uploads | [Project] | SSRF, API10 and file-path rules |

## 2. Lists
| List | Applies (Yes, Partly, No) | Why | Revisit when |
|---|---|---|---|

## 3. Rules
Status: Met (in place, with evidence), Gap (applies, not in place, tracked in section 4), Later (doesn't apply yet; the trigger says when), N/A (doesn't apply, with the reason). A range such as "SEC-ML-01 to SEC-ML-08" can share one row when every rule in it has the same status and reason.

| Rule | Status | How it's met in this project | Evidence | Trigger or gap |
|---|---|---|---|---|

## 4. Gaps
| Gap | Rule | What's missing | Plan | Owner | Due | Closed |
|---|---|---|---|---|---|---|

## 5. Exceptions
Rules that apply but are deliberately not followed, with the owner's approval. An expired exception becomes a gap, or is renewed.
| Exception | Rule | Where (file or line) | Reason | Compensating control | Approved by | Review by |
|---|---|---|---|---|---|---|

## 6. Validation log
| Date | Change (branch) | Catalog version | What changed in this file | By |
|---|---|---|---|---|
~~~~

## Appendix B: Template for `docs/changes/<branch name>/security.md`

~~~~markdown
# Security check: [change name]

| | |
|---|---|
| Branch | [branch] |
| Catalog version | [Version] |
| Checked at | Design: [date]; Deploy: [date] |
| By | [Owner] |

## 1. Does this change alter the project profile?
[No, or which features it adds or changes, such as sign-in, an AI feature, an outside service or a deployment.]

## 2. Rules this change touches
The rules that apply to the code this change writes or alters, including rules newly switched on by a profile change.

| Rule | What this change does about it | Test or evidence |
|---|---|---|

## 3. Results at Deploy
| Check | Result | Link or note |
|---|---|---|
| `npm run check` (or the project's check command) | Pass / Fail | |
| CI run | Pass / Fail | [link] |
| Review security pass | [Findings, or none] | |
| Secret scan | Pass / Fail | |
| Dependency scan | Pass / Fail | |

## 4. Gaps opened or closed
| Gap | Opened or closed | Note |
|---|---|---|

## 5. Applicability file updated?
[Yes: what changed in `docs/security/security_applicability.md`. Or no, with the reason.]
~~~~
