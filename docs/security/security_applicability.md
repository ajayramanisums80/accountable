# Security applicability: Accountable

Which OWASP lists and rules in `docs/standards/secure_coding_standards.md` apply to Accountable, how each is met, and what's missing. The layout follows Appendix A of the catalog.

| | |
|---|---|
| Catalog version checked against | 1.0.0 |
| ASVS level | 1 for now: a local app for one person, with no sign-in. Review this when sign-in or publishing arrives. |
| Last validated | 2026-12-15, on branch `harness`, after CI and its security scans were added (harness practice 4, steps 4b and 4c) |
| Validated by | [Owner] (drafted by the coding agent, for the owner's review) |
| Next validation | At the Design stage of the next change (dark mode) |

## When to validate again

- **At Design, for every change:** if the change alters the profile in section 1, update this file in the same change, before the plan is written. Record the check in `docs/changes/<branch name>/security.md`.
- **At Deploy:** as part of `docs/IMPROVE.md`, confirm the evidence still holds and the gaps are tracked.
- **When the catalog's version goes up,** or OWASP publishes a new edition of a list.
- **After a security finding or incident.**

## 1. Project profile

| Feature | Today | Turns on |
|---|---|---|
| Web frontend or HTTP server | Yes: React with Vite, and FastAPI, served on `localhost` only | Web list |
| API | Yes: a JSON API used only by its own frontend | API list |
| Sign-in, several users, roles | No: one person, no sign-in | Later: A07 rules, API1, API2 and API5 rules |
| Personal or sensitive data | Yes: contacts' names, emails and phone numbers, and free-text notes | Logging rules; a privacy impact assessment when the security process is applied |
| AI in the product | No. The AI Copilot is a planned later change. | Later: LLM and Agentic lists for the product |
| Coding agents in development | Yes: Claude Code, with a skill, a plugin, the Playwright MCP server, and hooks being added | LLM and Agentic lists for development |
| Trained or hosted models | No | No: ML list |
| Mobile app | No | No: Mobile list |
| CI/CD, deployments | Git hooks (practice 4a) and two GitHub Actions workflows: `ci.yml` (practice 4b) and `security.yml` (practice 4c). No deployment. | CI/CD list |
| Machine identities | None in the repo. CI uses only the token GitHub makes for each run, not kept in `.git/config`. It can read the repo, and in the CodeQL job also post findings. Each person's coding agent key is on their own machine. | Non-Human Identities list |
| Containers, cloud, serverless, low-code | No | No: Containers and other lists |
| Outside services called by the server, uploads | No | Later: SSRF, API10 and file-path rules |
| Third-party scripts in the browser | No: fonts are served by the app itself, and there are no outside scripts | Client-Side rules (met by having none) |

## 2. Lists

| List | Applies | Why | Revisit when |
|---|---|---|---|
| Web Application 2025 | Yes | It's a web app | (always) |
| API Security 2023 | Yes | It has an API | (always) |
| LLM Applications 2026 | Partly | Coding agents only | The AI Copilot is added |
| Agentic Applications 2026 | Partly | Coding agents only | The AI Copilot is added, or subagents are |
| Machine Learning 2023 | No | No models trained or hosted | A model is trained or fine-tuned |
| Mobile 2024 | No | No mobile app | A mobile app is planned |
| CI/CD 2022 | Yes, from the harness | Hooks and CI are being added | (always) |
| Non-Human Identities 2025 | Yes, from the harness | CI tokens, and coding agent keys | (always) |
| Containers | No | None used | Deployment is planned |
| Client-Side | Yes | It runs in a browser | (always) |
| Low-Code/No-Code | No | None used | A low-code tool is adopted |

## 3. Rules

Status:
- **Met:** in place, with evidence.
- **Gap:** applies but isn't in place. Tracked in section 4.
- **Later:** doesn't apply yet. The trigger says when it will.
- **N/A:** doesn't apply, with the reason.

Test files named below are in `backend/tests/` unless a path is given.

### 3.1 Web Application

| Rule | Status | How it's met in Accountable | Evidence | Trigger or gap |
|---|---|---|---|---|
| SEC-WEB-01 | Later | One person, no sign-in, so there are no permissions to check | | Sign-in or several users |
| SEC-WEB-02 | Later | No roles or owners yet | | Sign-in or several users |
| SEC-WEB-03 | Met | A change is let in only when its `Origin` is exactly the request's own scheme, host and port, or a listed CORS origin | `test_app.py`: `test_changes_from_another_website_are_refused`, `test_another_port_or_scheme_is_another_site` | |
| SEC-WEB-04 | Met | CORS is off unless `ACCOUNTABLE_CORS_ORIGINS` lists exact origins | `test_app.py`: `test_no_cors_headers_unless_an_origin_is_allowed`, `test_cors_settings_that_arent_exact_origins_are_refused` | |
| SEC-WEB-05 | Later | The server fetches no URLs | | An outside service is called |
| SEC-WEB-06 | Met | Debug is off, and the reset route exists only in test mode | `test_app.py`: `test_the_reset_route_is_only_there_in_test_mode` | |
| SEC-WEB-07 | Met | Host and CORS settings are checked at start, in the backend and in Vite. A bare `*`, a scheme, port or path are refused. | `test_app.py`: `test_host_settings_that_would_weaken_the_check_are_refused`; `frontend/allowedHosts.test.ts` | |
| SEC-WEB-08 | Gap | No Content Security Policy or other security headers | | GAP-01 |
| SEC-WEB-09 | Met | The backend and Vite answer only to `localhost`, `127.0.0.1` and names in `ACCOUNTABLE_ALLOWED_HOSTS` | `test_app.py`: `test_only_the_apps_own_host_names_are_answered`; `docs/security_fix.md` | |
| SEC-WEB-10 | Met | `package-lock.json` and `uv.lock` are committed. In CI, `scripts/install-if-needed.mjs` installs exactly what they say (`npm ci` for the root and `tools/eslint`, `uv sync --locked`). Tested in a clean copy on 2026-12-15: a `package.json` and a `pyproject.toml` out of step with their lock files were each refused. Built in practice 4b. First green run on GitHub: 2026-12-15, commit `4f5cd4b`. | Lock files; `scripts/tests/install-if-needed.test.mjs` | |
| SEC-WEB-11 | Met | Each library is named and justified in spec 2.1. New ones need the plan to make the case. | `docs/spec.md` 2.1 | |
| SEC-WEB-12 | Met | `npm run audit` runs `npm audit --audit-level=high` (the root, and the lint tools in `tools/eslint`) and pip-audit. It isn't in `npm run check`, because it needs the internet (`docs/STANDARDS.md` section 4, decision 3). `security.yml` runs it on every push and weekly. Tested on 2026-12-15: known-vulnerable npm and Python packages each failed the scan, and so did the npm one on GitHub in practice 5. Built in practice 4c. First green run on GitHub: 2026-12-15, commit `4f5cd4b`. | `npm run audit` on 2026-12-15: no known vulnerabilities in any of the three; `.github/workflows/security.yml`; `scripts/tests/security-scans.test.mjs` | |
| SEC-WEB-13 | Met | The CI actions are pinned to full commit SHAs, with the version in a comment, gitleaks to 8.30.1, and pip-audit by `uv.lock`; `scripts/tests/workflows.test.mjs` and `ci.test.mjs` check the pins stay. The Playwright MCP server is pinned to 0.0.87, checked by `scripts/tests/mcp-servers.test.mjs`. uv in CI is pinned to 0.13.15, checked by `workflows.test.mjs`. | `.github/workflows/`; `.mcp.json` | |
| SEC-WEB-14 | Later | No cryptography in the app | | Sign-in, or data leaving the computer |
| SEC-WEB-15 | Later | No tokens or secret IDs. ruff's `S311` already refuses Python's standard random generator, apart from the sample data's (SEXC-01). | `check:ruff` | Sign-in |
| SEC-WEB-16 | Later | Runs on `localhost` only. `docs/security_fix.md` says publishing needs HTTPS through a proxy. | `docs/security_fix.md` | Publishing |
| SEC-WEB-17 | Met | Pydantic models check every request, with a message for each field | `test_app.py`: `test_the_error_format`; each feature's API tests | |
| SEC-WEB-18 | Met | SQLAlchemy Core with bound parameters; no SQL built from strings. ruff's `S608` refuses SQL built from strings in Python. | `check:ruff` in `npm run check` | |
| SEC-WEB-19 | Met | No shell, `eval` or dynamic import with input. ruff's `S` rules refuse `eval`, `exec` and shell calls in Python (`S102`, `S307`, `S602` to `S607`). ESLint's `no-eval`, `no-implied-eval` and `no-new-func` refuse them in the frontend, the end-to-end tests and the Node scripts. | `check:ruff`, `check:eslint` | |
| SEC-WEB-20 | Met | React encodes all output. ESLint's `react/no-danger` refuses `dangerouslySetInnerHTML` in `frontend/src/`. | `check:eslint` | |
| SEC-WEB-21 | Later | No file paths from user input | | Uploads or file exports |
| SEC-WEB-22 | Gap | No threat model yet | | GAP-05 |
| SEC-WEB-23 | Gap | Deal values are limited to $1,000,000,000,000 in the form and the API. Text fields (names, emails, notes) have no length limit in validation. The database columns say 200 characters, but SQLite doesn't enforce that, and Postgres would refuse longer text with an unexpected error. | Deal value tests in `test_deals.py` and `frontend/src/lib/money.test.ts` | GAP-06 |
| SEC-WEB-24 to SEC-WEB-26 | Later | No sign-in | | Sign-in |
| SEC-WEB-27 | Met | `.env` is git-ignored, and the coding agent's `.env` hook blocks reading or writing it. `npm run check` runs gitleaks over the history and the working folder, ignored files included. `.gitleaks.toml` allows only the root `.env`, by path, with a comment saying why. The pre-commit hook scans the staged changes, redacted: a staged fake key was refused, naming the file, line and rule, and the key itself was never shown. CI runs the history and folder scans as its first steps, on the whole history (`fetch-depth: 0`). Built in practice 4b. First green run on GitHub: 2026-12-15, commit `4f5cd4b`. | `check:secrets-history`, `check:secrets-folder`, `check:secrets-staged` (pre-commit); `.github/workflows/ci.yml`; practice 5 on 2026-12-15: a fake key refused at commit, and stopped by CI in 13 seconds when the hook was skipped (`docs/harness_engineering.md` practice 5) | |
| SEC-WEB-28 | Met | The frontend holds no secrets | `check:secrets-history`, `check:secrets-folder`; review | |
| SEC-WEB-29 | Met | Deletes and moves run in one transaction each | Delete and move tests in `test_contacts.py`, `test_deals.py` and `test_organizations.py`; spec 2.2 | |
| SEC-WEB-30 | Met | No `pickle`, `yaml.load` or `eval` anywhere. ruff's `S301`, `S506` and `S307` refuse them in Python. | `check:ruff` | |
| SEC-WEB-31 | Later | Only unexpected errors are logged. Refused hosts and origins aren't. Low value while the app is local and single-user. | `backend/main.py` | Publishing, or sign-in |
| SEC-WEB-32 | Met | The error log has the method and path only, with no record data | `backend/main.py`; `test_app.py`: `test_an_unexpected_error_answers_in_the_error_format` | |
| SEC-WEB-33 | Met | One error handler inside the CORS layer answers 500 with a plain message, and logs the detail | `test_app.py`: `test_an_unexpected_error_answers_in_the_error_format`, `test_an_unexpected_error_keeps_its_cors_headers` | |
| SEC-WEB-34 | Met | Host and origin checks refuse when in doubt. Unsafe settings stop the app from starting. | `test_app.py` host and origin tests | |

### 3.2 API Security

| Rule | Status | How it's met in Accountable | Evidence | Trigger or gap |
|---|---|---|---|---|
| SEC-API-01 | Later | One person, so every record is theirs | | Several users |
| SEC-API-02 | Later | No sign-in | | Sign-in |
| SEC-API-03 | Met | Pydantic request models ignore fields they don't define, and each route returns a defined shape | The API tests check each response's shape (spec 2.3) | |
| SEC-API-04 | Gap | Deal values are limited (see SEC-WEB-23). There are no length limits on text. Rate and request-size limits wait for publishing. | | GAP-06; rate limits later, at publishing |
| SEC-API-05 | Met | No admin routes. The test-only reset route exists only in test mode. | `test_app.py`: `test_the_reset_route_is_only_there_in_test_mode` | |
| SEC-API-06 | Later | No sign-up, purchase or export flows | | Import or export, sign-up |
| SEC-API-07 | Met | One error format with the right status codes (400, 403, 404, 409, 422, 500), and no stack traces | `test_app.py`: `test_the_error_format` | |
| SEC-API-08 | Met | Spec 2.3 lists every route, and a test checks each one is mounted | `test_app.py`: `test_every_route_in_the_spec_is_mounted` | |
| SEC-API-09 | Later | Calls no outside APIs | | An outside service is called |

### 3.3 LLM Applications (coding agents only)

| Rule | Status | How it's met in Accountable | Evidence | Trigger or gap |
|---|---|---|---|---|
| SEC-LLM-01 | Gap | The coding agent treats tool output as data by its own design, but no repo rule says so | | GAP-07 |
| SEC-LLM-03 | Gap | No repo rule against pasting secrets or real data into prompts. The sample data is made up. | | GAP-07 |
| SEC-LLM-02, SEC-LLM-04 to SEC-LLM-12 | Later | No AI in the product. For coding agents, agency and supply chain are covered by SEC-AGT-02 and SEC-AGT-05. | | The AI Copilot |

### 3.4 Agentic Applications (coding agents only)

| Rule | Status | How it's met in Accountable | Evidence | Trigger or gap |
|---|---|---|---|---|
| SEC-AGT-01 | Gap | As SEC-LLM-01 | | GAP-07 |
| SEC-AGT-02 | Gap | Shared settings deny reading `./.env` and ask before `git push`. A PreToolUse hook blocks the file tools and shell commands from reading or writing `.env` and `.env.*` (not `.env.example`) anywhere in the repo, and allows commands that only name them, such as `ls .env`. Since 2026-12-16 the hook also covers private keys (`*.pem`, `*.key`), the app's database and the `data` folder as a whole, and names in capitals. The shared settings deny the same files as a second layer, and ask before `npm run seed`, which replaces all the data. Left: the live test of these additions. | `scripts/hooks/protect-env.mjs`; `scripts/tests/protect-env.test.mjs`; live on 2026-12-15: `cat .env`, `echo >> .env`, and Read and Write of `.env.*` files blocked | GAP-09 (live test) |
| SEC-AGT-03 | Met | `git push` asks. Other commands that aren't allowed ask by default. | `.claude/settings.json` | |
| SEC-AGT-04 | Met | There are no production credentials, since the app has no production | | Revisit at deployment |
| SEC-AGT-05 | Met | The Playwright MCP server, Microsoft's, is pinned to 0.0.87. Checked on 2026-12-16: no known vulnerabilities, and npm's attestations verified. The `frontend-design` plugin isn't pinned, by exception (SEXC-03). | `.mcp.json`; `scripts/tests/mcp-servers.test.mjs`; `.claude/settings.json` | |
| SEC-AGT-06 | Gap | Agents run on the developer's machine, not in a sandbox. Worktrees are available but not required. | | GAP-07 |
| SEC-AGT-07 | Met | `AGENTS.md`, settings and skills are in the repo and change through commits. Agent memory sits outside the repo, on the developer's machine. | `AGENTS.md`, `.claude/` | |
| SEC-AGT-08 | Later | No subagents yet | | Subagents are added |
| SEC-AGT-09 | Met | The end-of-turn hook sends a failing `npm run check:quick` back once, then lets the agent stop when it's already carrying on because of the hook, so it can't loop. The checks decide pass or fail, not the agent's report. Every hook has a timeout (10 seconds for the `.env` hook, 10 minutes for the end-of-turn hook). Turn and spend limits are set by each person in their own session. | `scripts/hooks/end-of-turn.mjs`; `scripts/tests/end-of-turn.test.mjs`; live test on 2026-12-15 | |
| SEC-AGT-10 | Met | The person reviews and commits every change. A review against `docs/REVIEW.md` runs before merge. | `docs/REVIEW.md` | |
| SEC-AGT-11 | Met | `AGENTS.md` says never to skip, delete or loosen a test | `AGENTS.md` Testing section | |
| SEC-AGT-12 | Met | Claude Code keeps session records on the developer's machine. The agent reports secrets or problems it finds. | | Retention period for the organization to set |
| SEC-AGT-13 | Met | The person commits. Agent commits carry a `Co-Authored-By` line. | git log | |

### 3.5 CI/CD

| Rule | Status | How it's met in Accountable | Evidence | Trigger or gap |
|---|---|---|---|---|
| SEC-CICD-01 | Later | One person, local merges. Branch protection needs the repository on a host with a team. | | Recommendation HR-4.10 |
| SEC-CICD-02 | Later | One person | | A team joins |
| SEC-CICD-03 | Met | Dependencies come from npm and PyPI through the lock files | Lock files | |
| SEC-CICD-04 | Later | No pull requests from forks | | Outside contributions |
| SEC-CICD-05 | Met | `permissions: contents: read` for both workflows. One job has more: CodeQL has `security-events: write`, to post its findings to the Security tab. A test refuses any other write permission. Built in practices 4b and 4c. First green run on GitHub: 2026-12-15, commit `4f5cd4b`. | `.github/workflows/`; `scripts/tests/workflows.test.mjs` | |
| SEC-CICD-06 | Met | CI uses no secrets, and the secret scan runs first. Checkout doesn't keep the token (`persist-credentials: false`), so the third-party code `npm run check` runs can't read it. Built in practice 4b. First green run on GitHub: 2026-12-15, commit `4f5cd4b`. | `.github/workflows/ci.yml`; `scripts/tests/ci.test.mjs` | |
| SEC-CICD-07 | Met | Every action is pinned to a full commit SHA. Every job has a timeout, runs on GitHub's own patched `ubuntu-24.04` image, and gives way to a newer push. Built in practices 4b and 4c. First green run on GitHub: 2026-12-15, commit `4f5cd4b`. | `.github/workflows/`; `scripts/tests/workflows.test.mjs` | |
| SEC-CICD-09 | Met | No release artifacts. The one tool downloaded in the pipeline, gitleaks, is checked against the SHA-256 from its release's checksums file, written into the workflow, before it runs. Built in practice 4b. First green run on GitHub: 2026-12-15, commit `4f5cd4b`. | `.github/workflows/ci.yml`; `scripts/tests/ci.test.mjs` | |
| SEC-CICD-10 | Met | GitHub keeps each run's log for 90 days and emails the person who pushed when a run fails. `scripts/tests/ci.test.mjs` fails if a security step or setting is removed from the workflow. The owner chose 90 days on 2026-12-15, which is GitHub's default. Built in practice 4b. First green run on GitHub: 2026-12-15, commit `4f5cd4b`. | `.github/workflows/ci.yml`; `scripts/tests/ci.test.mjs` | |
| SEC-CICD-11 | Met | The pre-commit hook runs the fast checks (format, lint, types, staged secrets). CI repeats every check on each push, because hooks can be skipped. Built in practice 4b. First green run on GitHub: 2026-12-15, commit `4f5cd4b`. | `lefthook.yml`; `scripts/hooks/pre-commit.mjs`; `.github/workflows/ci.yml` | |
| SEC-CICD-08 | Later | No outside CI apps | | One is added |

### 3.6 Non-Human Identities

| Rule | Status | How it's met in Accountable | Evidence | Trigger or gap |
|---|---|---|---|---|
| SEC-NHI-03 | Gap | No secrets in the repo (gitleaks clean, and now part of `npm run check`). On 2026-12-15 an API token was found in plain text in the owner's user-level coding agent settings, outside the repo. It's reported to the owner, and the value isn't recorded here. | gitleaks run | GAP-08 |
| SEC-NHI-01, SEC-NHI-02, SEC-NHI-04 to SEC-NHI-10 | Later | No stored machine identities. CI uses only GitHub's own token for each run, read-only. | | A stored token or key, or deployment |

### 3.7 Client-Side

| Rule | Status | How it's met in Accountable | Evidence | Trigger or gap |
|---|---|---|---|---|
| SEC-CLI-01 | Met | No third-party scripts. Fonts are served by the app (Fontsource). | `frontend/index.html` | |
| SEC-CLI-02 | Met | Nothing is kept in `localStorage` or `sessionStorage` | Search of `frontend/src/` on 2026-12-15 | Dark mode will store a setting there: not sensitive, but note it |

### 3.8 Lists that don't apply

| Rule | Status | Reason | Trigger |
|---|---|---|---|
| SEC-ML-01 to SEC-ML-08 | N/A | No models trained or hosted | A model is trained or fine-tuned |
| SEC-MOB-01 to SEC-MOB-10 | N/A | No mobile app | A mobile app is planned |
| SEC-CNT-01 to SEC-CNT-09 | N/A | No containers | Deployment in containers |
| SEC-LCNC-01 to SEC-LCNC-03 | N/A | No low-code tools | One is adopted |

## 4. Gaps

**Parked.** On 2026-12-15 the owner parked every gap below. Some will close during the harness work (practices 3 and 4). Before `harness` is merged into `main`, go through the list with the owner: mark what closed, and plan the rest.

| Gap | Rules | What's missing | Plan | Owner | Due | Closed |
|---|---|---|---|---|---|---|
| GAP-01 | SEC-WEB-08 | Content Security Policy and other security headers | Decided: with the publishing change. Two API headers are optional before then (`docs/STANDARDS.md` section 4, decision 4). | [Owner] | | |
| GAP-02 | SEC-WEB-12, SEC-WEB-18 to SEC-WEB-20 | Dependency scans (`npm audit`, `pip-audit`), and security lint rules (ruff `S`, ESLint `react/no-danger`, `no-eval`) | Decided (`docs/STANDARDS.md` section 4, decisions 2 and 3): lint rules in `npm run check` in practice 3; `npm run audit` in practice 3; scans in CI, on every push and weekly, in practice 4 | [Owner] | Harness branch | Narrowed 2026-12-15: the lint rules are in `npm run check` (SEC-WEB-18 to SEC-WEB-20 Met), and `npm run audit` exists. The scans in CI are built, on every push and weekly (practice 4c). The scan on push ran green on GitHub on 2026-12-15, so SEC-WEB-12 is Met. Left: the first weekly run, which starts once the workflow is on the fork's default branch. |
| GAP-03 | SEC-WEB-13, SEC-AGT-05 | MCP server unpinned. CI actions must be pinned when written. | Recommendation HR-1.3; pin actions in practice 4 (HR-4.6) | [Owner] | Harness branch | Narrowed 2026-12-15: the CI actions are pinned to commit SHAs (practice 4b). 2026-12-16: the MCP server is pinned (HR-1.3). Closed 2026-12-16: uv in CI is pinned to 0.13.15, and the `frontend-design` plugin has an exception (SEXC-03). |
| GAP-04 | SEC-WEB-10, SEC-WEB-27, SEC-AGT-09, SEC-CICD-05 to SEC-CICD-07, SEC-CICD-09 to SEC-CICD-11 | No hooks and no CI | Harness practice 4 | [Owner] | Harness branch | Narrowed 2026-12-15: the hooks are in (practice 4a), so SEC-AGT-09 is Met, and the secret scan runs on commit. CI is built (practice 4b), with locked installs, pinned actions and a read-only token, and ran green on GitHub on 2026-12-15. Closed 2026-12-15, when the owner chose to keep CI logs for 90 days (SEC-CICD-10). |
| GAP-05 | SEC-WEB-22 | No threat model | When the security process is applied (Prompt B in `docs/security_process/security_status.md`) | [Owner] | After Maintain | |
| GAP-06 | SEC-WEB-23, SEC-API-04 | No length limits on text fields. SQLite ignores the 200-character column size, and Postgres wouldn't. | A change that adds limits in validation and the forms, with tests | [Owner] | Before the move to Postgres | |
| GAP-07 | SEC-LLM-01, SEC-LLM-03, SEC-AGT-01, SEC-AGT-06 | Coding agent rules aren't stated in the repo | Add to `AGENTS.md` when it's next updated (the owner will do the `AGENTS.md` changes later) | [Owner] | | |
| GAP-08 | SEC-NHI-03 | An API token in plain text in a user-level coding agent settings file, on the owner's machine | Move it to the keychain or an environment variable set outside the file. Rotate it if the file was ever shared or synced. | Owner | | |
| GAP-09 | SEC-AGT-02 | The deny list covers only `./.env` | Recommendation HR-1.4 | [Owner] | | Narrowed 2026-12-15: the `.env` hook covers `.env` and `.env.*`, through the file tools and the shell. 2026-12-16: keys (`*.pem`, `*.key`), the database and the `data` folder are covered by the hook and by deny rules, with unit tests. Left: the live test, which the owner chose to do later (`docs/STATUS.md`, "Testing to do later"). |
| GAP-10 | SEC-WEB-14, SEC-WEB-15, SEC-WEB-18 to SEC-WEB-21 (the rules SAST checks) | No SAST scan | Decided (`docs/STANDARDS.md` section 4, decision 5): a CI job in practice 4, reporting at first, then failing | [Owner] | Harness branch | Narrowed 2026-12-15: the CodeQL job is built, reporting only (practice 4c). It ran on GitHub on 2026-12-15, for all three languages, and in practice 5 it found a planted path traversal that every other check missed. Its first three findings in our own code, all in the tooling, were fixed on 2026-12-16. All three were confirmed closed by the run of `01ec599`. CodeQL now fails the run on high and critical findings (`scripts/codeql-gate.mjs`). Closed 2026-12-16: it ran green on `harness` (`7462249`), and [blocked a planted path traversal](https://github.com/ajayramanisums80/accountable/actions/runs/49655225737) that the commit hook and all of `npm run check` let through. |

## 5. Exceptions

SEC- rules that apply but are deliberately not followed. A **gap** is a rule that should be met and will be. An **exception** is a rule deliberately not followed, with the owner's approval, a reason and a date to review it. Each exception names a compensating control: what reduces the risk instead. An expired exception becomes a gap, or is renewed. When the security process is applied, these also go into its verification file's exceptions table.

| Exception | Rule | Where (file or line) | Reason | Compensating control | Approved by | Review by |
|---|---|---|---|---|---|---|
| SEXC-01 | SEC-WEB-15, through ruff `S311` (standard random generator) | `backend/seed.py`, the line that makes the sample data's generator, marked `# noqa: S311` | The generator only picks the made-up sample data (times of day, which note text to use). It must be seeded, so the sample data is the same every time (spec 1.6), and the `secrets` module can't be seeded. Nothing in the app makes secrets, tokens or IDs with it. | S311 stays on everywhere else, so any other use of `random`, such as a token in the sign-in change, is still refused. The exception is one line, with a comment naming it. | Owner, 2026-12-15 | The sign-in change |
| SEXC-02 | ruff `S101` (`assert`) | `backend/tests/`, by path, in `pyproject.toml` | pytest checks results with `assert`. In app code an `assert` disappears when Python runs with `-O`, so S101 stays on there. | The allowance is for the tests folder only; app code is still checked. | Owner, 2026-12-15 (`docs/STANDARDS.md` section 4, decision 2) | When the test folder moves |
| SEXC-03 | SEC-AGT-05 (pinned plugins) | The `frontend-design` plugin, switched on in `.claude/settings.json` | It comes from Anthropic's own directory and follows its newest commit. Pinning it would mean keeping our own plugin list. | It's the only shared plugin, from the same company as the agent. What it helps write goes through the same checks and review as any other code. | Owner, 2026-12-16 | When another plugin is added, or the directory offers pinned versions |

## 6. Validation log

| Date | Change (branch) | Catalog version | What changed in this file | By |
|---|---|---|---|---|
| 2026-12-15 | `harness` | 1.0.0 | First version | Drafted by the coding agent, for the owner's review |
| 2026-12-16 | `harness` | 1.0.0 | GAP-03 closed: uv pinned in CI, SEXC-03 for the plugin, SEC-WEB-13 and SEC-AGT-05 Met. GAP-09: keys and the database covered by the hook and the shared settings; SEC-AGT-02 waits for the live test | The coding agent, for the owner's review |
| 2026-12-16 | `harness` | 1.0.0 | The Playwright MCP server pinned; GAP-03, SEC-WEB-13 and SEC-AGT-05 narrowed to uv in CI and the `frontend-design` plugin | The coding agent, for the owner's review |
| 2026-12-16 | `harness` | 1.0.0 | GAP-10 closed: the CodeQL gate proved on GitHub, passing on clean code and failing on a planted flaw | The coding agent, for the owner's review |
| 2026-12-16 | `harness` | 1.0.0 | CodeQL fails the run on high and critical findings, the owner's choice; its first three findings confirmed closed; GAP-10 narrowed to the first run on GitHub | The coding agent, for the owner's review |
| 2026-12-16 | `harness` | 1.0.0 | Practice 5, the security test: evidence added to SEC-WEB-12 and SEC-WEB-27; CodeQL's first three findings fixed; GAP-10 narrowed | The coding agent, for the owner's review |
| 2026-12-15 | `harness` | 1.0.0 | CI logs kept for 90 days, the owner's choice: SEC-CICD-10 Met, GAP-04 closed | The coding agent, for the owner's review |
| 2026-12-15 | `harness` | 1.0.0 | First green runs of both workflows on GitHub (commit `4f5cd4b`): SEC-WEB-10, SEC-WEB-12, SEC-WEB-27, SEC-CICD-05, SEC-CICD-06, SEC-CICD-07, SEC-CICD-09, SEC-CICD-11 now Met; SEC-CICD-10 waits for the log retention choice; GAP-02, GAP-04 and GAP-10 narrowed further | The coding agent, for the owner's review |
| 2026-12-15 | `harness` | 1.0.0 | Security scans added to CI (harness practice 4c): SEC-WEB-12 built and waiting for its first green run; SEC-CICD-05 records the CodeQL job's one write permission; SEC-CICD-07 covers both workflows; pip-audit now locked (SEC-WEB-13); GAP-02 and GAP-10 narrowed | The coding agent, for the owner's review |
| 2026-12-15 | `harness` | 1.0.0 | CI added (harness practice 4b): SEC-WEB-10, SEC-WEB-27, SEC-CICD-05 to SEC-CICD-07 and SEC-CICD-09 to SEC-CICD-11 built and waiting for the first green run (SEC-CICD-05 to SEC-CICD-10 now have a row each); SEC-WEB-13 narrowed to the MCP server; GAP-03 and GAP-04 narrowed | The coding agent, for the owner's review |
| 2026-12-15 | `harness` | 1.0.0 | The hooks added (harness practice 4a): SEC-AGT-09 Met; SEC-AGT-02, SEC-WEB-27 and SEC-CICD-11 narrowed; GAP-04 and GAP-09 narrowed | The coding agent, for the owner's review |
| 2026-12-15 | `harness` | 1.0.0 | The checks added (harness practice 3): SEC-WEB-18 to SEC-WEB-20 and SEC-WEB-30 now checked by ruff `S` and ESLint; gitleaks in `npm run check` with the `.env` allowance (SEC-WEB-27, SEC-WEB-28); `npm run audit` for SEC-WEB-12; GAP-02 narrowed to the CI scans; exceptions SEXC-01 (`S311` in `seed.py`, under SEC-WEB-15) and SEXC-02 (`assert` in the tests) | The coding agent, for the owner's review |
