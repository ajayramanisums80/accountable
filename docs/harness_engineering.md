# Harness engineering

The harness is everything around the code that keeps a coding agent, and the people working with it, on track:
- the instructions it reads;
- the permissions it has;
- the skills and MCP servers it can use;
- the standards it follows;
- the checks that catch mistakes;
- the hooks and CI that run those checks;
- the step that improves all of this after each change.

A good harness means the agent gets the same guidance, limits and feedback whoever runs it, so the team gets the same quality on every change.

This file covers:
1. what the repo has today;
2. the six practices, and what we do in each one, step by step;
3. recommendations for each practice, to discuss and review later;
4. templates for doing the same on a future feature or project.

**Nothing in the recommendations has been applied.** They are proposals only. The steps in section 2 are the agreed work for the `harness` branch. The recommendations in section 3 change nothing until they are reviewed and accepted.

The steps follow the course's Week 1 Day 4 instructions (`course/instructions/week1day4.md`). After the harness, the next change is dark mode, which goes through the six stages (Plan, Design, Build, Test, Deploy, Maintain) with the harness in place.

## 1. Where we start

A snapshot of the repo on `main` before the harness work begins (2026-12-15):

| Area | What the repo has today |
|---|---|
| Agent instructions | `AGENTS.md` (27 lines): where to find things, the Testing section, preferences. Points to `docs/intent.md`, `docs/TECH_STACK.md`, `docs/STATUS.md`. |
| Permissions (shared) | `.claude/settings.json`, which is committed: <ul><li>allows `npm test`;</li><li>denies `Read(./.env)`;</li><li>asks before `git push`;</li><li>enables the `frontend-design` plugin.</li></ul> |
| Permissions (personal) | `.claude/settings.local.json`, which is git-ignored: enables the Playwright MCP server and sets the brand skill to name-only. |
| Skills | `.claude/skills/brand/SKILL.md`: fonts, colours, surfaces and tone. |
| MCP servers | `.mcp.json`: Playwright MCP, started with `npx @playwright/mcp@latest`. |
| Docs | <ul><li>Product and change: `intent.md`, `spec.md`, `plan.md`, `STATUS.md`, `TECH_STACK.md`.</li><li>Review and lessons: `REVIEW.md`, `lessons_learned.md`.</li><li>Security: `security_fix.md` and `security_process/`.</li><li>Designs: `mockups/`.</li></ul> All of them sit flat in `docs/`. |
| Coding standards | None written down for the repo. A project-agnostic set exists in `docs/security_process/secure_coding_standards.md`. |
| Checks | `npm test` runs five suites through `scripts/test-all.mjs`: type check, start scripts, backend, frontend and end-to-end. There's no linter, formatter, complexity limit, Python type checker, coverage target or secret scan in the scripts. |
| Hooks | None: no git hooks and no coding-agent hooks. |
| CI | None: there's no `.github/` folder. |
| Improvement step | None written down. Lessons go to `docs/lessons_learned.md` by hand. |
| Tools on this machine | <ul><li>Node 26.1.0, uv 0.12.21, Python 3.12.</li><li>gitleaks 8.30.1 is already installed.</li><li>lefthook and ruff aren't installed globally.</li></ul> |
| Git | <ul><li>On `main`; everything so far was built on `main`, with no feature branches.</li><li>The only remote is `origin`, the course's repo. There's no fork remote yet.</li></ul> |
| Secret scan today | `gitleaks git` (241 commits) and `gitleaks dir` both report no leaks. |

## 2. The six practices

| # | Practice | What we do | Who | Commit |
|---|---|---|---|---|
| 1 | Shared capabilities | Start the `harness` branch; install gitleaks; check that `AGENTS.md`, permissions, skills and MCP servers suit the whole team | Person | (none) |
| 2 | The repo as memory | Reorganize the docs for future changes | Agent | `Harness: reorganize the docs` |
| 3 | Enforced standards | Write the coding standards, then add the checks | Person writes, agent wires up | `Harness: coding standards`, `Harness: npm run check` |
| 4 | Feedback in the loop | Add the hooks, then CI, then the security scans in CI | Agent, person pushes | `Harness: hooks`, `Harness: CI and security scans` |
| 5 | Security | Prove a leaked secret and four other flaws are stopped by the hooks or by CI | Person, agent makes the changes | (throwaway branch), then `Harness: security test` |
| 6 | Harness discipline | Add the improvement step, then merge `harness` into `main` | Agent, person merges | `Harness: improve` |

These six practices cover the six activities we agreed on:
- reorganizing the docs is practice 2;
- the coding standards and the checks are practice 3;
- the hooks and CI are practice 4;
- the improvement step is practice 6.

Practice 1 (shared capabilities) comes first, and practice 5 (security) proves the hooks and CI work.

### Practice 1: Shared capabilities

**Goal:** every teammate, and every agent session, starts from the same setup. Anything the team relies on is committed to the repo. Anything personal stays out of it.

**What we do:**
1. Start the branch from `main`:
   ```
   git checkout main
   git checkout -b harness
   ```
   Use the name `harness`, which the course and these docs use.
2. Install gitleaks once per machine:
   - Mac: `brew install gitleaks`;
   - Windows: `winget install -e --id Gitleaks.Gitleaks`.

   This machine already has 8.30.1, so this step is done here.
3. Go through the four shared capabilities and confirm each suits the team:
   - **`AGENTS.md`:** the one set of instructions every agent reads. It says where things are, how to test, and the preferences.
   - **Permissions:** the team's rules go in `.claude/settings.json`, which is committed. Personal choices go in `.claude/settings.local.json`, which is git-ignored.
   - **Skills:** `.claude/skills/` (today, `brand`) is committed, so every session gets the same brand rules.
   - **MCP servers:** `.mcp.json` is committed, so everyone gets the same servers (today, Playwright). Each person approves them on first use.

**Deliverables:** the `harness` branch, and gitleaks on the machine.

**Done when:**
- `git branch --show-current` prints `harness`;
- `gitleaks version` prints a version;
- the team agrees the four shared capabilities are right. Section 3 lists what might change.

### Practice 2: The repo as memory

**Goal:** the repo holds what an agent needs to know, laid out so each new change finds the right context without reading everything. `spec.md` describes the whole product as it is now. Each change keeps its own intent and plan in its own folder.

**What we do (agent prompt, from the course):**

```
Please reorganize the docs, ready for future changes. Move docs/intent.md and docs/plan.md into docs/changes/mvp/. Rewrite docs/spec.md so it describes the whole product as it stands today, bringing in the problem statement from the intent and removing anything that makes the intent the authority. Update AGENTS.md: spec.md is the first thing to read, each change has a folder docs/changes/<branch name>/ with its intent.md and plan.md, and only the current change's folder gets read. Add a line to docs/REVIEW.md to flag code that spec.md doesn't describe. Don't change any code.
```

**Result:**
```
docs/
  spec.md              the whole product as it stands (read first)
  STATUS.md, TECH_STACK.md, REVIEW.md, ...
  changes/
    mvp/
      intent.md
      plan.md
    <branch name>/     one folder per later change, e.g. dark-mode/
      intent.md
      plan.md
```

**Checks before committing:**
- no code changed (`git diff --stat` shows only `docs/` and `AGENTS.md`);
- links in the docs still resolve;
- `npm test` still passes.

**Commit:** `Harness: reorganize the docs`.

### Practice 3: Enforced standards

There are two steps: first write the standards, then make tools enforce them.

#### Step 3a: Write the coding standards

**Goal:** a short `docs/STANDARDS.md`, written by the person in their own words: how code should be written here, what won't be accepted, and what good looks like.

**What we do:**
1. The person writes `docs/STANDARDS.md` by hand. A short file is fine. The agent doesn't write it.
2. Agent prompt:
   ```
   Point to docs/STANDARDS.md from AGENTS.md, and add a line to docs/REVIEW.md to check changes against it. Don't change docs/STANDARDS.md.
   ```

**Commit:** `Harness: coding standards`.

#### Step 3b: Add the checks

**Goal:** one command, `npm run check`, that fails when the code breaks a rule a tool can check. This is the longest step. Reaching the coverage target can mean writing many new tests.

**Agent prompt (from the course; the coverage number can be lowered or removed):**

```
Add npm run check, which runs all of these and fails if any of them fails:
- Prettier and ESLint for the frontend, using the recommended TypeScript, React Hooks and accessibility rules
- ruff format and ruff check for the backend
- A maximum cyclomatic complexity of 15 per function, using ESLint's complexity rule and ruff's C901 rule
- tsc for the frontend and ty for the backend
- gitleaks across the repo, allowing the git-ignored .env
- npm test, with unit test coverage of at least 80%
Add npm run check:quick, which runs the same checks without the end-to-end tests. Add npm run format to fix the formatting. Fix what the checks find, without weakening any rule. If a rule doesn't suit this project, ask me first. Add npm run check to AGENTS.md, run it and show me the output.
```

**The prompt for this repo (updated 2026-12-15).** It replaces the course prompt above. It follows the decisions in `docs/STANDARDS.md` section 4, and the coding and security applicability files:

```
Add the checks that enforce docs/STANDARDS.md. First read docs/STANDARDS.md (section 4 has the agreed decisions), docs/standards/coding_standards.md, docs/coding/coding_applicability.md and docs/security/security_applicability.md.

Add npm run check, which runs all of these. It runs every step even when one fails, prints a summary as scripts/test-all.mjs does, and exits with 1 if any step failed:
- Prettier, and ESLint for the frontend and the end-to-end tests, with the recommended TypeScript, React Hooks and accessibility (jsx-a11y) rules, plus react/no-danger and no-eval
- ruff format and ruff check for the backend, including ruff's S (bandit) rules, with assert allowed in backend/tests only
- A maximum cyclomatic complexity of 15 per function, using ESLint's complexity rule and ruff's C901 rule
- tsc for the frontend and the end-to-end tests, run once (npm test already runs it), and ty for the backend
- gitleaks across the repo and its history, allowing only the git-ignored .env, by path, in .gitleaks.toml with a comment saying why
- npm test, with coverage floors set in the test tools' config files: 95% for the backend, using pytest-cov. For the frontend, measure first with Vitest's coverage, then set the floor at today's figure rounded down to the nearest 5 if it's 80% or more, or at today's figure if it's lower. Leave out only files with no logic, such as main.tsx, and record each one as an exception in docs/coding/coding_applicability.md.
Add npm run check:quick, which runs the same checks without the end-to-end tests, and npm run format, which fixes the formatting. Add npm run audit, which runs npm audit --audit-level=high and uv run --with pip-audit pip-audit. Keep audit out of npm run check, because it needs the internet.

Add Python tools with uv add --dev and run them with uv run. Fix what the checks find at its cause, without weakening, switching off or ignoring any rule. To raise coverage, test real behaviour through public interfaces, never chart markup or internals. If a rule doesn't suit this project, ask me first. If I agree, record it as an exception with the reason: in docs/coding/coding_applicability.md, or in docs/security/security_applicability.md for a security rule. Don't change the catalogs in docs/standards/ or the rules in docs/STANDARDS.md.

When everything passes:
- In AGENTS.md, make npm run check the command to run before calling work finished, in place of npm test.
- Update docs/coding/coding_applicability.md and docs/security/security_applicability.md: the tools that now exist, each rule these checks now meet as Met with its evidence, the gaps they close or narrow (CGAP-01, GAP-02), the exceptions, and a line in each validation log.
- Update the Parked gaps table and the Harness section in docs/STATUS.md.
- Add any lessons to docs/lessons_learned.md section 2.10.

Run npm run check, npm run check:quick and npm run audit, and show me their output, the coverage for each side with the floor you set, and how long check and check:quick take. Leave the commits to me.
```

**What each check catches:**

| Check | Catches |
|---|---|
| Prettier, ruff format | Formatting drift, so diffs show only real changes |
| ESLint (TypeScript, React Hooks, jsx-a11y) | Common bugs, hook misuse, accessibility gaps |
| ruff check | Common Python bugs and unsafe patterns |
| Complexity 15 (ESLint `complexity`, ruff `C901`) | Functions too tangled to review or test |
| tsc, ty | Type errors in TypeScript and Python |
| gitleaks | Secrets in files or history (the git-ignored `.env` allowed) |
| npm test with coverage | Broken behaviour, and code with no tests |

**Rules for this step:**
- Fix what the checks find. Don't turn off or loosen a rule; ask first.
- Python tools are added with `uv add --dev` and run with `uv run`, as `AGENTS.md` says.

**Done when:**
- `npm run check` passes, and the output is shown;
- `npm run check:quick` and `npm run format` exist;
- `AGENTS.md` names `npm run check`.

**Commit:** `Harness: npm run check`.

### Practice 4: Feedback in the loop

**Goal:** mistakes are caught as early and as cheaply as possible:
- the agent's own turn catches them first;
- then the commit;
- then CI on every push, with the security scans that are too slow or too changeable for a hook.

#### Step 4a: Add the hooks

**Agent prompt (from the course):**

```
Add three hooks:
- A lefthook pre-commit hook that formats the staged files, then runs lint, types and gitleaks. Skip the tests, so that it stays quick.
- A hook for this coding agent that runs npm run check:quick when you finish a turn and sends any failure back to you to fix. It should block once and then let you stop, so it can't loop forever.
- A hook for this coding agent that blocks any edit to .env.
Test each one and tell me how you tested it. If this coding agent doesn't support one of these hooks, tell me.
```

**The prompt for this repo (updated 2026-12-15).** It replaces the course prompt above. It builds on step 3b's scripts, and brings in recommendations HR-4.1 to HR-4.4:

```
Add the hooks that feed the checks back while working. First read docs/STANDARDS.md (MS-03), docs/coding/coding_applicability.md (section 2 and CS-CHK-05) and docs/security/security_applicability.md (SEC-AGT-02, SEC-AGT-09, SEC-WEB-27, GAP-04 and GAP-09).

Add three hooks. Write each hook's logic as a Node script in scripts/hooks/, so it runs the same on Mac, Linux and Windows, is checked by npm run check, and has tests in scripts/tests/.

1. A lefthook pre-commit hook. Add lefthook with npm as a dev dependency, and install the hooks from a prepare script, so npm install sets them up for everyone. On commit it:
   - formats only the staged files (Prettier, and ruff format for Python) and stages the result, without committing the unstaged lines of a partly staged file;
   - then runs lint and types through the scripts npm run check already uses (check:eslint, check:ruff, test:types, check:ty), so the hook and the check can't drift apart;
   - then runs gitleaks on the staged changes only, with --redact. The full history scan stays in npm run check and CI.
   It skips the tests, so it stays quick. If gitleaks isn't installed, it says where to get it and fails.

2. A Stop hook for this coding agent that runs npm run check:quick when you finish a turn. On failure it sends you the summary and the failing steps' output, trimmed to what you need to fix it. It blocks once: if you're already continuing because of this hook, it lets you stop, so it can't loop. It skips the run when nothing in the working folder has changed since the last run that passed, so a turn that only answers a question doesn't wait for the checks.

3. A PreToolUse hook for this coding agent that blocks reading, editing or writing .env and .env.* files (except .env.example) anywhere in the repo, the same files .gitignore keeps out:
   - the file tools: any edit or write to one of those files;
   - shell commands that read one (such as cat, less, head, tail, grep, source, or < redirection) or write one (such as >, >>, tee, sed -i, cp, mv, rm, or truncate);
   - shell commands that only name one, without reading or writing it (such as ls .env, test -e .env, or git status), are allowed.
   The message says the person edits .env by hand. Its tests cover each kind of command, both blocked and allowed.

Put the agent hooks in the shared .claude/settings.json, so they apply to everyone using the repo.

Test each one and tell me how you tested it:
- unit tests for each script with sample hook input, run by npm run test:scripts;
- the pre-commit hook for real: stage a lint error and see the commit refused; stage a fake key and see gitleaks refuse it; stage a badly formatted file and see it committed formatted; then undo every test commit and file;
- the agent hooks for real where this session can: try to read and edit .env, directly and through the shell, and see each blocked, and see ls .env allowed; end a turn with a failing check and see the failure come back once and only once. If the hooks only load in a new session, say so and tell me what to try after restarting.
If this coding agent doesn't support one of these hooks, tell me. Time the pre-commit hook and the end-of-turn hook, and tell me how long each takes.

When everything passes, including npm run check:
- In AGENTS.md, say what the hooks do, that a failure sent back by the end-of-turn hook is fixed at its cause, and never to skip hooks with --no-verify (MS-03).
- Update docs/coding/coding_applicability.md and docs/security/security_applicability.md: the tools, the rules these hooks now meet or narrow (CS-CHK-05, SEC-AGT-02, SEC-AGT-09, SEC-WEB-27) with evidence, the gaps they close or narrow (CGAP-02, GAP-04, GAP-09), and a line in each validation log.
- Update the Parked gaps table and the Harness section in docs/STATUS.md, and "How to run it" if the setup changes.
- Add lessons to docs/lessons_learned.md in a new section 2.11 for this practice.
Don't change the catalogs in docs/standards/ or the rules in docs/STANDARDS.md. Leave the commits to me.
```

**Why the prompt differs from the course's:**

| Change | Why |
|---|---|
| The hook's lint and type steps call step 3b's scripts (`check:eslint`, `check:ruff`, `test:types`, `check:ty`) | "Lint" here is ESLint and ruff with the complexity and security rules, and "types" is tsc and ty. Calling the same scripts as `npm run check` means the hook can never check something different (CS-CHK-05). Together they took about 4 seconds in step 3b. |
| gitleaks scans only the staged changes, with `--redact` (HR-4.2) | The commit stays quick. The history and folder scans already run in `npm run check`, and will run in CI. Redaction keeps a real secret out of the terminal and logs. |
| lefthook comes from npm, and a `prepare` script installs the hooks (HR-4.1) | `install-if-needed.mjs` already runs `npm install`, so everyone gets the hooks with no extra step. Hooks installed by hand get skipped. |
| Formatting restages only what was staged | Restaging a partly staged file whole would commit lines the person hadn't staged. |
| The hook logic is in Node scripts with tests | The hooks work on Windows too (spec 1.7), with no `jq` or bash. `npm run check` lints and tests the hooks themselves. |
| The end-of-turn hook blocks once, using the hook input's flag that it's already continuing | Claude Code tells a Stop hook whether the turn is already continuing because of a stop hook, so the hook can block once and can't loop. |
| The failure sent back is trimmed to the summary and the failing steps | The full `check:quick` output runs to hundreds of lines of passing tests. The agent only needs what failed. |
| The end-of-turn hook skips a run when nothing changed since the last pass (HR-4.4) | Otherwise every turn that only answers a question waits about 17 seconds. Slow hooks get switched off. |
| The `.env` hook covers `.env.*` too, and reads as well as writes | It matches what `.gitignore` keeps out (GAP-09). Shell reads such as `cat .env` get around today's `Read(./.env)` deny rule, and shell writes get around a file-tools-only hook (HR-4.3). |
| Shell commands that only name `.env` are allowed (owner's choice) | `ls .env` or `test -e .env` shows only that the file exists, which is harmless and sometimes useful. Blocking only reads and writes keeps the hook from getting in the way. |
| No hook blocks `git commit --no-verify` (owner's choice) | The CI in step 4b runs every check on each push, so a commit that skipped its hooks is still caught. `AGENTS.md` states MS-03. |
| Live tests may need a new session | Claude Code loads hooks when a session starts, so the agent says what it couldn't test live, rather than claiming it did. |
| The docs to update are listed, as in step 3b | The applicability files, `STATUS.md`, `AGENTS.md` and the lessons stay current with the code. |

| Hook | Where it runs | What it does | How we test it |
|---|---|---|---|
| Pre-commit (lefthook) | git, for any person or agent | Formats the staged files, then runs lint, types, and gitleaks on the staged changes | Stage a lint error, a fake key, and a badly formatted file, and see the first two refused and the third committed formatted |
| End of turn (agent `Stop` hook) | Claude Code, when it finishes a turn | Runs `npm run check:quick` when something changed. On failure it sends the failing steps back once, then lets the agent stop. | Break a check, end a turn, and see the failure come back once and only once |
| Protect `.env` (agent `PreToolUse` hook) | Claude Code, before a file edit or a shell command | Blocks reading, editing or writing `.env` and `.env.*` (not `.env.example`). Allows commands that only name the file. | Unit tests for each kind of command; then try `cat .env`, an edit and `echo x > .env` and see each blocked, and `ls .env` allowed |

**Commit:** `Harness: hooks`.

#### Step 4b: Feedback in the loop: CI

The second half of practice 4. Step 4a's hooks catch mistakes on the machine, and they can be skipped. CI repeats every check on each push, where nothing can be skipped.

**First, by the person:**
- fork the course repo on GitHub, and add the fork as a remote called `fork`;
- open the fork's **Actions** tab and enable workflows.

`origin` is the course's repo. Never push to it. `docs/git_fork_steps.md` has every git step, with fixes for a refused push.

**Agent prompt (from the course):**

```
Add .github/workflows/ci.yml with one job named check that runs on every push to any branch. It installs gitleaks and runs it across the repo first, so a leaked secret fails the run straight away. Then it installs Node and uv, and runs npm run check with the Google Chrome already on GitHub's runner. If it fails, upload the Playwright report. Add no secrets. astral-sh/setup-uv has no major version tags like v10, so use the full version number of its latest release, and let it install the latest uv.
```

**The prompt for this repo (updated 2026-12-15).** It replaces the course prompt above. It builds on step 3b's scripts and step 4a's hooks, and brings in recommendations HR-1.8 and HR-4.5 to HR-4.8:

```
Add CI: .github/workflows/ci.yml, with one job named check that runs on every push to any branch (not on tags).

The workflow:
- Runs on ubuntu-24.04, with permissions: contents: read, timeout-minutes: 30, and a concurrency group per branch that cancels a run once a newer push replaces it.
- Pins every action to a full commit SHA, with its version in a comment. Look up each action's latest release when you write it. astral-sh/setup-uv has no major version tags like v10, so use the SHA of its latest full release, and let it install the latest uv.
- Checks out with fetch-depth: 0, so gitleaks sees the whole history, and persist-credentials: false.
- Sets up Node from a new .nvmrc pinned to the major version this machine runs, with the npm cache keyed on both lock files (root and tools/eslint).
- Installs gitleaks 8.30.1, the version this machine has, from its GitHub release, and checks the download against the release's checksums file. Then, before anything else is installed, it runs npm run check:secrets-history and npm run check:secrets-folder, so a leaked secret fails the run straight away.
- Sets up uv with its cache, then runs npm run check. Its precheck installs the dependencies. The end-to-end tests use the Google Chrome already on the runner; don't install Playwright's browsers.
- If the run fails, uploads the Playwright HTML report and test-results/ (traces and screenshots), kept for 7 days. Add the HTML reporter to playwright.config.ts only when CI is set, and set it never to open the report. Keep the list reporter.
- Uses no secrets.

Make scripts/install-if-needed.mjs install exactly what the lock files say when the CI environment variable is set: npm ci for the root and for tools/eslint, and uv sync --locked. That way CI fails when a lock file is out of step with package.json or pyproject.toml. On a person's machine it keeps running npm install and uv sync. Test both.

Add scripts/tests/ci.test.mjs, which reads the workflow and checks that:
- every action is pinned to a SHA with a version comment;
- permissions are read-only, and no secrets are used;
- checkout uses fetch-depth 0 and persist-credentials: false;
- the secret scans come before setup-uv and npm run check;
- the gitleaks download is checked against its checksum;
- the report upload runs only on failure.

Before I push, prove it the way CI will run it. Copy the tracked and new files (git ls-files -co --exclude-standard) into a scratch folder, make it a git repo, and run CI=true npm run check there. Tell me how long it took. Don't push; I push to the fork.

Update AGENTS.md (CI in the Hooks section), both applicability files (CS-CHK-05 and CGAP-02; SEC-WEB-27, the SEC-CICD rows, GAP-04; validation logs), STATUS.md (Harness, Parked gaps, the fork remote in the prerequisites) and lessons section 2.11. Mark a row Met only after I report a green run. When I paste the run's result, fix any failure at its cause and record how long the run took.

Don't change the catalogs in docs/standards/ or the rules in docs/STANDARDS.md. Leave the commits to me.
```

**Why the prompt differs from the course's:**

| Change | Why |
|---|---|
| The early secret scan runs the npm scripts, with Node set up first | The gitleaks arguments live in `package.json`, and `.gitleaks.toml` holds the one allowance. Calling the same scripts keeps one definition. Setting up Node takes a few seconds and needs no `npm install`, so the scan still comes first. |
| gitleaks is pinned to 8.30.1 and checked against its checksum | HR-4.7. The same version, so the same rules, as the pre-commit hook and `npm run check` on the machine. A checksum proves the download is the real one; piping an install script into the shell proves nothing. |
| Actions are pinned to a SHA, with the version in a comment | HR-4.6. A tag can be moved and a SHA can't. The course's setup-uv note still applies: the comment names its full version. |
| `permissions: contents: read`, a timeout and `concurrency` | HR-4.5: least privilege, no run left hanging for hours, and no queue of runs a newer push has replaced. |
| `persist-credentials: false` | By default, checkout leaves GitHub's token in `.git/config`, and `npm run check` then runs a lot of third-party code that could read it. Nothing later needs the token. |
| `fetch-depth: 0` | HR-4.7. A shallow checkout gives gitleaks only the last commit, so the history scan would miss old leaks. |
| A new `.nvmrc` | HR-1.8. `package.json` says Node 24 or later, and this machine runs 26. setup-node needs one version, and teammates should use the same one. |
| `ubuntu-24.04` rather than `ubuntu-latest` | `latest` moves to a new image without warning, and Chrome's version comes with the image. Naming the image keeps runs repeatable until we choose to move. |
| `npm ci` and `uv sync --locked` in CI, done inside `install-if-needed.mjs` | Today the precheck runs `npm install` and `uv sync`, which quietly update a lock file that's out of step, so CI would pass anyway. Doing it in the precheck keeps one install path. If the workflow installed on its own, the precheck would find no install stamp and install a second time. |
| The HTML reporter, only in CI | `playwright.config.ts` has only the `list` reporter, so the course's "upload the Playwright report" would upload nothing. The HTML report holds the traces and screenshots. Local runs stay as they are. |
| Caches for npm and uv | HR-4.8. The course's run took about 15 minutes. |
| The full `npm run check`, not `check:quick` | The end-to-end tests are the one suite no hook runs, so CI is the only automatic place they're enforced. HR-4.9 (moving to `check:quick`) stays for later. |
| gitleaks also runs again inside `npm run check` | It takes seconds, and CI then runs exactly the same check as the machine. |
| `ci.test.mjs` | GitHub Actions can't run on the machine. The test stops a later edit from quietly dropping a security setting (HR-5.4). |
| A run in a clean copy with `CI=true` before pushing | It catches a file that never made it into git, the stricter install, and lock drift, without a 15-minute round trip to GitHub. |
| Docs marked Met only after a green run | Until then the workflow is only a file. A passing run is the evidence. |

Left as they are: lefthook in CI (`npm ci` runs `prepare`, which installs the pre-commit hook in the runner's checkout; harmless, since nothing commits there), and HR-4.10 branch protection (merges into `main` happen on the machine, so a rule on the fork wouldn't enforce anything yet).

**Then, by the person:**
```
git add .
git commit -m "Harness: CI"
git push fork harness
```
Watch the run in the **Actions** tab until it passes. The course's run took about 15 minutes. Ignore GitHub's offer of a pull request, since the merges happen locally.

**If CI fails but your machine passes:** GitHub runs Linux on a small machine. Read the error, find the root cause, fix it on the branch and push again. Don't skip or weaken the test.

**Known problems:**
- **"Set up job" fails:** an action version doesn't exist. Use the full version of `astral-sh/setup-uv`'s latest release.
- **Browser:** use the Chrome already on the runner. Don't install Playwright's Chromium.

#### Step 4c: Feedback in the loop: security scans in CI

Two scans that look for security problems the other checks can't see. They carry out decisions 3 and 5 in `docs/STANDARDS.md` section 4. The course doesn't have this step.

| Scan | The question it answers | Tool | On a finding |
|---|---|---|---|
| Dependency scan, also called SCA (software composition analysis) | Does a package we use have a publicly known vulnerability? | `npm audit` on both npm lock files, and pip-audit on the Python packages, through `npm run audit` | Fails the run: npm on high and critical, Python on any |
| SAST (static application security testing) | Does our own code have a security flaw, such as user input reaching a database query? | CodeQL, with its `security-extended` queries, on the TypeScript and JavaScript, the Python, and the workflow files | Reports to the fork's **Security** tab, and fails the run on high and critical. It only reported until 2026-12-16. |

**Why they're in CI and not in a hook**

A check belongs at the earliest point where it's fast, works offline, and gives the same answer for the same code. These two don't meet that for a hook:

| | Pre-commit hook | End-of-turn hook | `npm run check` | CI |
|---|---|---|---|---|
| Time it can take | About 4 seconds | About 17 seconds | About a minute | Minutes |
| Must work offline | Yes | Yes | Yes | No |
| Dependency scan | No | No | No | **Yes** |
| SAST with CodeQL | No | No | No | **Yes** |
| The fast security checks: secrets, ruff's `S` rules, ESLint's security rules | Yes | Yes | Yes | Yes |

The dependency scan:
- **It needs the internet.** It asks npm's and PyPI's advisory services about each package. A hook would stop people committing on a train, and `npm run check` is meant to work offline.
- **Its answer changes when the code doesn't.** A vulnerability published this morning would refuse a commit that fixes a typo. The person would be blocked by something they didn't cause, and would learn to use `--no-verify`.
- **A hook would miss the common case.** Most new vulnerabilities are found in packages that are already installed. Nobody commits anything that day, so no hook runs. Only a schedule catches those, and CI has one.

SAST:
- **It's slow.** CodeQL builds a database of the whole codebase, then runs its queries over it. That takes minutes, against a 4-second commit.
- **It's a large separate tool.** Each person would have to install it. CI gets it ready-made.
- **Its findings need judgement.** Some will be false alarms. A finding needs a place where it can be read, discussed and dismissed with a reason. The Security tab does that, and a refused commit doesn't.
- **The hooks already have the fast part.** ruff and ESLint flag a risky line, such as `eval`. CodeQL follows a value through several functions and files, from where a user types it to where it's used. A lint rule looks at one place and can't do that.

CI is also the one place that can't be skipped: hooks can be, with `--no-verify`.

**How it's built, and why**

| Choice | Why |
|---|---|
| Its own workflow, `.github/workflows/security.yml`, apart from `ci.yml` | A vulnerability published today then shows as "Security scans" failing, while "CI" stays green. It's clear the code didn't break. It also protects `ci.yml`: GitHub disables workflows with a schedule when a public repo is forked, and `ci.yml` has no schedule. |
| On every push to any branch | It catches a vulnerable package or a flaw on the branch that adds it, before the merge. |
| Every week too, Mondays at 06:17 UTC | It catches new vulnerabilities in packages that haven't changed, and runs CodeQL's newer queries on old code. The odd minute avoids the busy start of the hour, when GitHub delays schedules. |
| By hand too (`workflow_dispatch`) | To rerun after a fix, or when a vulnerability is in the news. GitHub shows the button only once the file is on the default branch. |
| The dependency job runs `npm run audit` | The same script as on the machine, so a failure in CI can be repeated locally with one command. |
| pip-audit is now a locked dev dependency (`uv run pip-audit`) | It ran as `uv run --with pip-audit`, which fetches the newest release each time. CI would have run a version nobody had reviewed (SEC-WEB-13). |
| `UV_LOCKED` is set for the dependency job | It scans exactly the versions in `uv.lock`, and fails if that file is out of step. |
| npm fails on high and critical; Python fails on any | npm's lower levels are often in build tools and can't be reached. pip-audit has no severity filter. If that gets noisy, a single finding can be ignored by its ID, with the owner's approval and a recorded exception. |
| CodeQL, not Semgrep | Decision 5: CodeQL if the fork is public, and it is. Code scanning is free for public repos. |
| `security-extended` queries | They include the default queries plus more, with more false alarms. Reviewed on 2026-12-16, before it started failing runs: kept, because its three findings in our code led to one real fix and one stricter test. Review it again if false alarms start blocking work. |
| CodeQL covers the workflow files too (`actions`) | A workflow runs code with a token, so a flaw there matters as much as one in the app. |
| It leaves out `course/` and `community_contributions/` | That's course material and other students' work. Nothing of Accountable's is left out, and a test checks the list. |
| `security-events: write`, on the CodeQL job only | It's needed to post findings to the Security tab. It's the only write permission in either workflow, and it can't change code. A test refuses any other. |
| SAST reported only, at first | Decision 5. Turning it on as a blocker before the first findings are read would make every run red from day one, and people ignore a check that's always red. |
| The same safety settings as `ci.yml` | Actions pinned to a commit SHA, no secrets, no token left behind, a time limit. `scripts/tests/workflows.test.mjs` checks them for every file in `.github/workflows/`, so a new workflow is covered from the start. |

**How it was tested**

| Test | Result |
|---|---|
| `npm run audit` in a clean copy with nothing installed, as the job runs it | Passed, 6 seconds |
| The same, with `lodash` 4.17.20 in the lock file (a known high vulnerability) | Failed, naming the package |
| pip-audit on `jinja2` 2.11.2 (known vulnerabilities) | Failed, naming them |
| `pyproject.toml` out of step with `uv.lock` | Refused |
| Both workflows against GitHub's workflow schema, actionlint, and zizmor (a security linter for workflows) | No errors. zizmor's strictest mode had two minor notes: a job without a display name, and a permission whose comment it didn't recognize. |
| Eight ways of weakening `security.yml`: an action on a tag, extra write permissions, the token kept, no schedule, a failure ignored, the backend left out, a secret used | The tests caught all eight |
| CodeQL itself, which runs only on GitHub | The first push, 2026-12-15: it ran for all three languages, in 42 to 68 seconds each |

**Then, by the person:**
1. Commit and push to the fork, as in step 4b.
2. In the fork's **Actions** tab, look for two workflows: "CI" and "Security scans". If "Security scans" says it's disabled, select **Enable workflow**.
3. In the fork's **Security** tab, open **Code scanning**. It shows the default branch first, so filter by the branch `harness`.
4. Go through the findings with the agent. Fix each one, or dismiss it with a reason.
5. In the fork's settings, turn on **Dependabot alerts**. GitHub then tells you about a new vulnerability when it's published, without waiting for Monday. Leave **Dependabot security updates** off: they open pull requests, and merges here happen on the machine.

**Good to know:**
- The weekly run and Dependabot alerts use only the fork's default branch. They start once `harness` is merged into `main` (practice 6) and `main` is pushed to the fork.
- GitHub switches schedules off in a public repo after 60 days with no activity. The Actions tab shows it.

**SAST now fails the run (2026-12-16).** CodeQL's first three findings were fixed and its list was empty, so the owner chose to turn on blocking, as decision 5 planned.

| Choice | Why |
|---|---|
| A small script, `scripts/codeql-gate.mjs`, is the last step of each CodeQL job | CodeQL's own action only reports on a push. GitHub can block on findings in a pull request, but merges here happen on the machine. |
| It fails on a score of 7.0 or more, GitHub's "high" and "critical" | The same line as the dependency scan. Medium and low findings are still listed in the Security tab. |
| It reads the results file CodeQL writes, not GitHub's list of alerts | The file belongs to this run, so the answer can't be out of date. It needs no extra permission, and it can be tested on the machine. |
| It fails when it can't read the results | A check that read nothing would otherwise look the same as clean code. |
| The log names the kind of finding, not the file | Anyone with a GitHub account can read a public repo's logs. The Security tab shows the file and line, to the repo's owner only. |
| It runs after the findings are posted | A failed run still has its details in the Security tab. |

**How it was proved on GitHub (2026-12-16)**

| Test | Result |
|---|---|
| `harness`, with no findings (`7462249`) | Passed in all three CodeQL jobs |
| A throwaway branch, `codeql-gate-test`, with one route that opens any file the user names (flaw 4 from practice 5) | The commit hook let it through, and "CI" passed all 12 checks. [Security scans failed](https://github.com/ajayramanisums80/accountable/actions/runs/49655225737): CodeQL (python) stopped at "Fail on high and critical findings" with `high: Uncontrolled data used in path expression (py/path-injection), 1 finding`. |

In practice 5 the same flaw left every run green.

**When it fails:** open the fork's Security tab, filter by the branch, and fix the finding at its cause. Dismissing it there **doesn't** turn the run green, because a dismissal leaves no trace in the repo. If a finding is a false alarm, reword the code first, as we did with finding 3. If that can't work, ask the owner, and record the exception in `docs/security/security_applicability.md`.

**Commit:** `Harness: CI and security scans`, together with step 4b if that isn't committed yet.

### Practice 5: Security

**Goal:** prove the secret scan works at both layers. The pre-commit hook stops a leaked key on the machine. CI stops it when someone skips the hook.

**What we do (person):**
1. Start a throwaway branch: `git checkout -b make-it-fail`.
2. Add a line at the top of `frontend/src/main.tsx` with a made-up key of 32 random letters and digits:
   ```
   // const apiKey = "<32 random letters and digits>";
   ```
3. Try to commit (`git add .`, then `git commit -m "Fake key"`). The pre-commit hook should refuse it.
4. Skip the hook and push:
   ```
   git commit --no-verify -m "Fake key"
   git push fork make-it-fail
   ```
   The Actions run should fail within a minute, at the secret scan.
5. Clean up on both the machine and the fork:
   ```
   git checkout harness
   git branch -D make-it-fail
   git push fork --delete make-it-fail
   ```
   gitleaks scans every branch, so `npm run check` stays red until the branch is deleted in both places.

**Done when:**
- the hook refused the commit;
- CI failed at the secret scan;
- the throwaway branch is gone locally and on the fork.

#### What we did in this repo (2026-12-15)

The course tests one thing, a fake key. We tested five, one for each kind of security check, so we'd know which layer catches what. The person made the branch, the commits and the pushes. The agent made the changes, checked each one with its tool first, and read the results.

**The changes on `make-it-fail`.** None was used by the app, and none reached `harness`.

| # | Change | Where | What it stands for |
|---|---|---|---|
| 1 | A made-up key of 32 random characters, in a comment | `frontend/src/main.tsx`, line 1 | A leaked secret |
| 2 | A component that shows raw HTML with `dangerouslySetInnerHTML` | `frontend/src/ProofRawHtml.tsx` | Cross-site scripting |
| 3 | A route that puts user input in a shell command | `backend/proof_shell.py` | Command injection |
| 4 | A route that opens any file the user names | `backend/proof_path.py` | Path traversal |
| 5 | `lodash` 4.17.20, which has a known high vulnerability | `package.json` and `package-lock.json` | A vulnerable package |

**What happened, step by step**

| Step | Done by | Outcome |
|---|---|---|
| End of the agent's turn, with all five in | The end-of-turn hook | Sent back three failures, for 1, 2 and 3 |
| Normal commit, with all five in | Person | **Refused** in 4.15 seconds: `eslint`, `ruff` and `secrets` failed. The key was shown as `REDACTED`, with its file and line. |
| Key taken out | Agent | Secret scans clean. The key was never committed. |
| Push 1: flaws 2 to 5, committed with `--no-verify` | Person | [CI failed](https://github.com/ajayramanisums80/accountable/actions/runs/49644691362) in 2 minutes 59 seconds, on `eslint` and `ruff`; the other 10 checks passed. [Security scans failed](https://github.com/ajayramanisums80/accountable/actions/runs/49644691369): the dependency scan, on `lodash`. |
| CodeQL's findings read in the Security tab | Person | Flaw 3, "Uncontrolled command line", critical. Flaw 4, "Uncontrolled data used in path expression", high. |
| Push 2: a new fake key, committed with `--no-verify` | Person | [CI failed](https://github.com/ajayramanisums80/accountable/actions/runs/49647451208) in 13 seconds, at "Scan the git history for secrets". `npm run check` never started. |
| `make-it-fail` deleted on the machine and on the fork | Person | Checked: gone from both, and the history scan is clean again |

**Which layer caught what**

| Flaw | End-of-turn hook | Pre-commit hook | CI: `npm run check` and secret scans | CI: security scans |
|---|---|---|---|---|
| 1. Fake key | Caught | Caught | Caught, gitleaks | Not its job |
| 2. Raw HTML | Caught | Caught | Caught, ESLint `react/no-danger` | Not listed by CodeQL |
| 3. Shell command | Caught | Caught | Caught, ruff `S602` | Caught, CodeQL |
| 4. File path | Missed | Missed | Missed | **Caught, CodeQL only** |
| 5. Old `lodash` | Missed | Missed | Missed | **Caught, dependency scan only** |

**What it showed**
- Every flaw was caught by at least one layer, and no layer caught all five. Flaws 4 and 5 are the reason step 4c exists.
- Skipping the hook with `--no-verify` didn't get anything past CI.
- Flaw 4 didn't fail any run, because CodeQL only reports for now. Someone has to open the Security tab to see it. CodeQL has failed the run on high and critical findings since 2026-12-16 (step 4c), so the same flaw would now stop it.
- CodeQL didn't list flaw 2, most likely because no user input reaches that component. ESLint flags the risky line wherever it is, so the two complement each other.

**How our steps differ from the course's, and why**

| Difference | Why |
|---|---|
| The key is pushed last, on its own | The secret scan is CI's first step, so with a key in the branch CI never reaches the other checks. |
| Each push waits for the one before to finish | A newer push cancels the older run. |
| The results are written on `harness`, not on `make-it-fail` | Anything committed on the throwaway branch is lost with it. |
| CodeQL's findings are read before the branch is deleted | They belong to the branch, so they may go with it. |
| `harness` isn't pushed until the branch is gone from both places | gitleaks scans every branch, so the key would fail CI for `harness` too. |

`--no-verify` breaks MS-03, and was used for these two commits only, with the owner's approval (CEXC-03).

**CodeQL's findings in our own code.** The first scan of `harness` listed three, all rated high and all in the tooling, not the app:

| # | Finding | Where | What we did |
|---|---|---|---|
| 1, 2 | Potential file system race condition | `scripts/hooks/format-staged.mjs` | Real, though small. The commit hook read a file, formatted it, then wrote it back, so an edit saved in between was overwritten, and a file deleted in between came back. Two new tests failed and proved it. The hook now compares and writes through one open file, and leaves a file that has changed. |
| 3 | Missing regular expression anchor | `scripts/tests/install-if-needed.test.mjs` | A false alarm: the test only checks that a message has the right link in it. It now compares the whole message, which is also a stricter test. |

The next push (`01ec599`) ran green, and CodeQL's list for `harness` was empty: all three are closed.

**Commit:** `Harness: security test`.

### Practice 6: Harness discipline

**Goal:** the harness gets better after every change. A mistake that happens twice becomes a rule, or a check that catches it.

**What we do (agent prompt, from the course):**

````
Create docs/IMPROVE.md with exactly this text, and add a line to AGENTS.md to follow it at Deploy, after the review fixes and before the merge.

# Improve the harness

Run this at Deploy, after the review fixes and before the merge.

1. Look at what went wrong on this change: the review's findings, what the person corrected and what the checks caught.
2. For a mistake that has happened twice, add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. If a tool can catch it, add it to the checks instead.
3. Remove anything out of date.
4. Improve this file, so that the next round makes a better change. Keep this as the last step.
````

**The prompt for this repo (2026-12-16).** It replaces the course prompt above, and was agreed with the owner over three rounds: no reference to this file, no lessons step, and the prompt begins at "Create".

````
Create docs/IMPROVE.md with exactly this text:

# Improve the harness

Run this at Deploy, after the review fixes and before the push and the merge.

1. Look at what went wrong on this change: the review's findings, what the person corrected, what the hooks caught, and what CI or the security scans caught.
2. For a mistake that has happened twice, make it hard to repeat. If a tool can catch it, add it to the checks instead of writing a rule:
   - A check, at the earliest layer that catches it: `npm run check`, a hook in `scripts/hooks/`, or a workflow in `.github/workflows/`. A slow check, or one that needs the internet, goes in CI, not a hook. Give a new check tests, and record the rule it meets, with evidence, in `docs/coding/coding_applicability.md` or `docs/security/security_applicability.md`. Never loosen, switch off or ignore a rule without asking the person first.
   - A correction in `AGENTS.md` or `docs/REVIEW.md`, where no tool can catch it. Keep `AGENTS.md` short, and move detail into the file it points to.
   - A suggestion for `docs/STANDARDS.md`, for the person to make. Don't edit that file.
3. Add a line to the change log at the end of this file: the date, what changed in the harness and why, and this change's numbers — how long `npm run check` and `check:quick` took, how long CI ran, how many review findings there were, and how many failures the hooks or CI caught.
4. Remove anything out of date in the harness: `AGENTS.md`, the docs it points to, the checks, hooks and workflows. Every few changes, look over the whole harness — instructions, permissions, skills, MCP servers, checks, hooks and CI — and remove what no longer earns its place.
5. Improve this file, so that the next round makes a better change. Keep this as the last step.

## Change log

| Date | What changed in the harness | Why |
| --- | --- | --- |

Add one line to the Changes section of AGENTS.md: at Deploy, after the review fixes and before the merge, follow docs/IMPROVE.md.

Then follow the file once, for the harness change itself. The Harness section of docs/STATUS.md is the record of what went wrong on it and what caught each thing. Write the change log's first line with the harness's numbers, and remove anything out of date. Keep this light: most of it is already written down.

When everything is in place, update the Harness section of docs/STATUS.md.

Run npm run check before calling it finished. Don't change the rules in docs/STANDARDS.md or the catalogs in docs/standards/. Leave the commits to me.
````

**Why the prompt differs from the course's:**

| Change | Why |
|---|---|
| Step 1 names the four records: the review's findings, the person's corrections, the hooks, and CI and the security scans | The layers exist now, and practice 5 showed no one layer catches everything: the hooks caught three of the five planted flaws, only CodeQL caught the file path, only the dependency scan caught the old `lodash`. The sweep has to read all four. |
| Step 2 splits "the checks" into three homes, each with its own rule | `npm run check`, the hooks and CI are separate homes, and step 4c set the placement rule: a slow check, or one that needs the internet, goes in CI, not a hook. A new check follows the pattern every practice used: tests, and the rule it meets recorded with evidence in the applicability files. |
| "Never loosen, switch off or ignore a rule without asking the person first" is stated in the file | `AGENTS.md` says it for tests. `IMPROVE.md` is the file that edits the harness, so the rule belongs there too. |
| "Keep `AGENTS.md` short, and move detail into the file it points to" (HR-6.5) | `AGENTS.md` is read at the start of every session, so every line costs context. `IMPROVE.md` is the file that edits it. |
| No lessons step (HR-6.1, turned down) | The owner's call: `docs/lessons_learned.md` is optional, and a standing file must work unchanged on a project without one. Lessons stay a habit at the end of each stage, proposed in conversation, not enforced by this file. |
| The change log, with each change's numbers (HR-6.2, HR-6.3) | "Remove anything out of date" needs the reason each rule or check exists; the log is that record. The numbers say whether the harness is getting better or only bigger, and `STATUS.md` already collects them. |
| Step 4 looks over the whole harness every few changes (HR-6.4) | Harnesses grow, and an unused rule costs every session's context and every person's time. |
| "Before the merge" becomes "before the push and the merge" | The push starts CI, and this step's own edits belong in that one run, not a second push. |
| No reference to this file | The owner's call: `harness_engineering.md` is for understanding the branch, not a standing instruction, and a file that points at it breaks on the next project. The one principle worth keeping (slow or internet-needing checks go in CI) is stated in `IMPROVE.md` itself. |
| The wrapper begins at "Create docs/IMPROVE.md" | The owner's choice: no preamble. The instruction stands alone, and the paragraphs after the file's text name what to read. |
| The prompt runs the file once, on the harness change itself | Every control here was proved before it was trusted (practice 5, the CodeQL gate). An `IMPROVE.md` that has never run is an untested step, and dark mode shouldn't be its first execution. The pass is light, because `STATUS.md` already holds the record. |

**What it does:** at every Deploy, between the review fixes and the push, the agent sweeps the change's failures from the four records. Anything that has happened twice becomes hard to repeat: a check at the earliest layer that catches it, a correction in `AGENTS.md` or `docs/REVIEW.md` where no tool can, or a suggestion for `docs/STANDARDS.md`, which only the person edits. Each round writes the change log with the numbers, and removes what's out of date, with a look over the whole harness every few changes. The file improves itself last.

**The benefits:** a mistake is caught earlier and cheaper with every change, and a check catches it every time, where a rule has to be remembered. The harness is self-limiting: the log and the sweep keep it from only growing, and the numbers show whether it earns its keep. The discipline is the same whatever the change and whoever runs it. The person keeps authority over `docs/STANDARDS.md` and over any loosened rule. The first run, on the harness change, needed no new rule: its repeated mistakes (unpinned versions, docs drift, the formatter's read-then-write race) were already caught by checks, or by this file.

**Commit:** `Harness: improve`.

**Then merge (person):**
```
git checkout main
git merge harness
git branch -d harness
```

**Done when:**
- `docs/IMPROVE.md` exists;
- `AGENTS.md` says to follow it at Deploy;
- `harness` is merged into `main`;
- CI is green on `main`.

### After the harness: dark mode

Dark mode goes through the six stages on its own branch, `dark-mode`, with the harness in place. It differs from the MVP's stages in four ways:
- `docs/changes/dark-mode/` holds its `intent.md` and `plan.md`;
- `docs/spec.md` is edited on the branch at Design, and that diff is the design;
- `npm run check` replaces `npm test`;
- `docs/IMPROVE.md` runs at Deploy, after the review fixes.

The prompts are in the course's Part 2. Lessons from each stage go into `docs/lessons_learned.md`.

## 3. Recommendations (for review later, nothing applied)

These are proposals. None of them change any file now. Each one has an ID, so it can be accepted, changed or turned down at the review.

### Practice 1: Shared capabilities

| ID | Recommendation | Why |
|---|---|---|
| HR-1.1 | Name the branch `harness`, not `hareness`. | The course's instructions, the CI notes and this file all use `harness`. A typo here carries into every later command. |
| HR-1.2 | Add a fork of the course repo as a remote called `fork`, and never push to `origin`. | CI needs a repo you own. `origin` is the course's repo. |
| HR-1.3 | Pin the Playwright MCP server to a version in `.mcp.json`, replacing `@latest`. | `@latest` pulls whatever was published last on each start. A pinned version is the same for everyone, and a bad release can't arrive unnoticed. |
| HR-1.4 | Widen the shared deny list in `.claude/settings.json` to cover:<ul><li>`Read(./.env.*)`, keeping `.env.example` allowed;</li><li>`Edit` and `Write` of `.env`;</li><li>key files (`*.pem`, `*.key`);</li><li>the local database (`data/**`).</li></ul> | Today only `Read(./.env)` is denied. The protect-`.env` hook covers edits. The deny list is a second layer, and it covers reads, which the hook doesn't. |
| HR-1.5 | Add `npm run check`, `npm run check:quick` and `npm run format` to the shared allow list once they exist. Keep `git push` on ask. | The agent can then run the checks without a prompt each time, while pushes still need a person. |
| HR-1.6 | Decide whether the Playwright MCP server should be on for everyone. If so, add it to the shared settings. Today it's switched on only in the personal `settings.local.json`. | A teammate who clones the repo doesn't get the server switched on, so screenshot steps behave differently for them. |
| HR-1.7 | Add `lefthook` as a root npm dev dependency, installed by `npm install`, and ruff, ty and coverage tools as uv dev dependencies. Avoid global installs, except gitleaks. | The whole team then gets the same versions from the lockfiles, with no separate setup step. |
| HR-1.8 | Pin the Node version in an `.nvmrc` or `.node-version` file, next to the existing `.python-version`. | `package.json` says Node 24 or later, but this machine runs 26. CI and teammates should use one known version. |
| HR-1.9 | Add a short "For contributors" list to `README.md` (gitleaks, the fork remote, `npm run check`), keeping it concise. | Shared setup that isn't written down isn't shared. |
| HR-1.10 | Keep API tokens and keys out of every Claude Code settings file, both user and project. Use the system keychain, environment variables set outside the file, or an `apiKeyHelper` script. | Settings files are easy to copy, share or commit by accident. gitleaks scans the repo only, not the home folder. |
| HR-1.11 | Write down why each shared item is enabled: the `frontend-design` plugin, the brand skill, the Playwright MCP server. A line each in `AGENTS.md` or `TECH_STACK.md` is enough. | So a teammate knows what each one is for and when it can be removed. |

### Practice 2: The repo as memory

| ID | Recommendation | Why |
|---|---|---|
| HR-2.1 | Move `docs/security_fix.md` into `docs/changes/mvp/` along with `intent.md` and `plan.md`. | It records fixes made during the MVP's review. It belongs to that change, not to the product. |
| HR-2.2 | Decide where `docs/mockups/` lives. Either keep it in `docs/` and have the spec point to the chosen mockup, or move it into `docs/changes/mvp/`. | The mockups were made for the MVP, but the spec still relies on the chosen one. |
| HR-2.3 | Keep `STATUS.md` short: the current state, how to run it, and Ideas for later. Move the long MVP history into `docs/changes/mvp/`. | `STATUS.md` is 156 lines and mostly history. Agents read it at the start of every change. |
| HR-2.4 | Keep the project-agnostic files (`lessons_learned.md`, `security_process/`, this file) together, for example in a `docs/process/` folder. Only move them when the security process is unparked. | They describe how we work on any project, not this product. The security process is parked, and its files mustn't change until then. |
| HR-2.5 | Update `docs/REVIEW.md` so its "Matches spec.md and plan.md" pass points to the current change's `docs/changes/<branch>/plan.md`. | After the move, `plan.md` is no longer at `docs/plan.md`. |
| HR-2.6 | Add a link check (for example `markdown-link-check`, or a small script) to `npm run check`. | Moving docs breaks relative links, and nothing checks them today. |

### Practice 3: Enforced standards

| ID | Recommendation | Why |
|---|---|---|
| HR-3.1 | Measure today's coverage before choosing the target. Use 80% if it's close. If not, set a lower floor and raise it with each change. | Reaching 80% at once is the longest step. A floor that only rises still stops coverage falling. |
| HR-3.2 | Use `@vitest/coverage-v8` for the frontend and `pytest-cov` (via `uv add --dev`) for the backend, with the target in their config files, not on the command line. | The target is then visible in review and the same everywhere. |
| HR-3.3 | Make `npm run check` run every step even when one fails, then print a summary, as `scripts/test-all.mjs` already does. | One run shows every problem, not just the first. |
| HR-3.4 | Make sure the type check runs once. `npm test` already runs `tsc`, so `npm run check` shouldn't run it a second time. | It saves time on every check and every hook. |
| HR-3.5 | Allow only the git-ignored `.env`, by path, in `.gitleaks.toml`, with a comment saying why. Allow nothing else without asking. | Each allow is a hole in the secret scan, and it should be visible and justified. |
| HR-3.6 | Add dependency scans to `npm run check`: `npm audit --audit-level=high` and `uv run --with pip-audit pip-audit`. | Known-vulnerable packages are a common risk and cheap to check. This matches activity 7 of the security process, which stays parked and unchanged. |
| HR-3.7 | When a function goes over the complexity limit, split it. Don't add an ignore comment. If an ignore is truly needed, it needs a reason and the person's approval. | Otherwise ignores pile up and the limit stops meaning anything. |
| HR-3.8 | Use `docs/security_process/secure_coding_standards.md` as a reference when writing `docs/STANDARDS.md`, without copying it. | It's a ready list of rules to choose from. The person still writes their own short file. |

### Practice 4: Feedback in the loop

| ID | Recommendation | Why |
|---|---|---|
| HR-4.1 | Install the lefthook hooks automatically. Add a root `prepare` or `postinstall` script that runs `lefthook install`. | Hooks that each person must install by hand get skipped. |
| HR-4.2 | Run gitleaks on staged changes only in the pre-commit hook (`gitleaks git --staged` or `gitleaks protect --staged`, depending on the version), and on the whole history in CI. | The hook stays fast, and CI still catches everything. |
| HR-4.3 | Make the protect-`.env` hook also block shell commands that write to `.env` (for example `>`, `tee` or `sed -i`). | Edits through the shell would otherwise get around the file-edit hook. |
| HR-4.4 | Time `npm run check:quick`. If it takes over about a minute, trim what the end-of-turn hook runs. | A slow end-of-turn hook makes every turn slow, and people start switching it off. |
| HR-4.5 | In CI, set `permissions: contents: read` and a `timeout-minutes`, and cancel runs a newer push has replaced (`concurrency` with `cancel-in-progress`). | Least privilege, no runs stuck for hours, and less waiting. |
| HR-4.6 | Pin GitHub Actions to a full commit SHA, with the version in a comment. | Tags can be moved, and a SHA can't. This is the usual supply-chain advice for CI. |
| HR-4.7 | Check out with `fetch-depth: 0` in CI, so gitleaks scans the whole history. Install gitleaks from a release with a checksum check, not by piping a script into the shell. | A shallow checkout scans only the last commit. A checksum proves the tool is the real one. |
| HR-4.8 | Cache npm and uv downloads in CI. | Shorter runs. The course's run took about 15 minutes. |
| HR-4.9 | Plan the switch CI to `npm run check:quick`, as the course does on Day 5, once the end-to-end tests run reliably on each machine. | The end-to-end tests take most of the CI time. |
| HR-4.10 | Once the repo is on a host with branch protection, protect `main`: require the `check` job to pass, and allow no direct pushes. | It enforces the branch-per-change process. Until then, it's a team rule. |

### Practice 5: Security

| ID | Recommendation | Why |
|---|---|---|
| HR-5.1 | Keep evidence of the test: the hook's refusal message and the link to the failed CI run. Put them in the harness lessons, or in the security process's records later. | A control is proved only by its evidence. |
| HR-5.2 | Also test the protect-`.env` hook, and the deny list from HR-1.4 if it's accepted, in the same session. | Both are security controls, and both should be seen to work. |
| HR-5.3 | Make the fake key random and not shaped like a real provider's key. | It can't be mistaken for, or match, a real credential. |
| HR-5.4 | Repeat the test whenever the hooks, gitleaks or CI change. | A change to the harness can quietly turn a control off. |

### Practice 6: Harness discipline

| ID | Recommendation | Why |
|---|---|---|
| HR-6.1 | Make `docs/IMPROVE.md` also propose generalized lessons for `docs/lessons_learned.md`. | Lessons then get recorded at the same point in every change, not only when remembered. |
| HR-6.2 | Keep a short harness change log at the end of `docs/IMPROVE.md`: the date, what changed, and why. | Shows why each rule or check exists, so stale ones can be removed with confidence. |
| HR-6.3 | Track a few numbers per change: how long `npm run check` takes, how long CI takes, how many review findings there were, and how many hook or CI failures. | Shows whether the harness is getting better or just bigger. |
| HR-6.4 | Look over the whole harness every few changes: `AGENTS.md`, permissions, skills, MCP servers, checks, hooks and CI. Remove what no longer earns its place. | Harnesses grow, and unused rules cost every agent's context and every person's time. |
| HR-6.5 | Keep `AGENTS.md` short. Move detail into the files it points to. | It's read at the start of every session, so every line costs context. |

## 4. Templates for future features and projects

### 4.1 Harness checklist for a new project

Copy this list into the new project's harness doc, and fill in each `[Project: ...]`.

**Practice 1, shared capabilities**
- [ ] Work happens on a branch per change. `main` only receives merges.
- [ ] A remote you own exists for CI. Name: [Project: remote name].
- [ ] `AGENTS.md` lists where things are, how to test and check, and the preferences.
- [ ] Shared permissions are committed in [Project: agent settings file]:
  - [ ] secrets are denied;
  - [ ] the check commands are allowed;
  - [ ] pushes need a person.
- [ ] Personal settings are git-ignored.
- [ ] Skills are committed: [Project: skills list].
- [ ] MCP servers are committed and pinned to versions: [Project: servers].
- [ ] Tool versions are pinned: [Project: runtime version files].
- [ ] gitleaks is installed.

**Practice 2, the repo as memory**
- [ ] `docs/spec.md` describes the whole product as it stands.
- [ ] `docs/changes/<branch>/` holds each change's `intent.md` and `plan.md`.
- [ ] `AGENTS.md` says: read `spec.md` first, then only the current change's folder.
- [ ] `docs/REVIEW.md` flags code that the spec doesn't describe.

**Practice 3, enforced standards**
- [ ] The person wrote `docs/STANDARDS.md` in their own words.
- [ ] `AGENTS.md` and `docs/REVIEW.md` point to `docs/STANDARDS.md`.
- [ ] `npm run check` (or [Project: check command]) runs:
  - [ ] format and lint;
  - [ ] the complexity limit [Project: limit];
  - [ ] types;
  - [ ] the secret scan;
  - [ ] the dependency scan;
  - [ ] tests with coverage [Project: target].
- [ ] A quick check (no end-to-end tests) and a format command exist.

**Practice 4, feedback in the loop**
- [ ] A pre-commit hook formats staged files, then runs lint, types and the secret scan. It's installed automatically.
- [ ] An agent end-of-turn hook runs the quick check and blocks only once.
- [ ] An agent hook blocks edits to secret files.
- [ ] CI runs on every push:
  - [ ] the secret scan first;
  - [ ] then the full check;
  - [ ] least-privilege permissions, a timeout, and pinned actions.
- [ ] Security scans run in CI, in their own workflow:
  - [ ] the dependency scan, on every push and weekly, failing on [Project: severity];
  - [ ] SAST, reporting first, then failing on [Project: severity] once the first findings are dealt with. It also fails when its results can't be read.

**Practice 5, security**
- [ ] A fake key is refused by the hook.
- [ ] The same key, pushed with the hook skipped, fails CI.
- [ ] One flaw for each other security check (lint rules, dependency scan, SAST) is caught by the layer it's meant for.
- [ ] The key is pushed last, and the results are written on the main working branch.
- [ ] Evidence is kept.
- [ ] The throwaway branch is deleted everywhere.

**Practice 6, harness discipline**
- [ ] `docs/IMPROVE.md` exists, and runs at Deploy after the review fixes and before the merge.
- [ ] Lessons go to [Project: lessons file].
- [ ] The harness change log is kept up to date.

### 4.2 A feature through the six stages, with the harness

Replace `<feature>` with the branch name, such as `dark-mode`. Commit after each stage. Start a fresh agent session where it says so.

| Stage | What happens | Prompt (shape) | Commit |
|---|---|---|---|
| Start | Branch from an up-to-date `main` | `git checkout main`, then `git checkout -b <feature>` | (none) |
| Plan | Write `docs/changes/<feature>/intent.md`: problem, proposed outcome, constraints, not in this change, success criteria. The agent asks at most three questions. | "Create docs/changes/<feature>/intent.md with the text below. Then read it with docs/spec.md and ask me about anything unclear, at most three questions. Update the intent with my answers." | `Plan: intent.md agreed` |
| Design | Update `docs/spec.md` to describe the product as it will be. The person reads the diff, which is the design. Concerns are listed and resolved. | "Read docs/changes/<feature>/intent.md and update docs/spec.md so it describes the product with <feature>, as it will be once this change is merged. [Use the relevant skills.] List any concerns at the top of your reply." | `Design: spec.md` |
| Build (plan) | Write `docs/changes/<feature>/plan.md` with four sections: Files that change, Order of work, Risks, and Proof. No code yet. | "Read the intent and docs/spec.md and write docs/changes/<feature>/plan.md with four sections: Files that change, Order of work, Risks and Proof. Order the work in phases. Proof lists the unit and end-to-end tests. Don't write any code yet." | `Build: plan.md` |
| Build (code) | Fresh session. Implement the plan in order, with the tests. | "Implement docs/changes/<feature>/plan.md, following its order of work. Write the tests in its Proof section and run them as you go. Leave the commits to me." | `Build: <feature>` |
| Test | `npm run check` passes. The person goes through the success criteria by hand. | "Run npm run check and fix failures until it passes. Then [collect the evidence in the success criteria], and show me the output." | `Test: checks and evidence` |
| Deploy (review) | Fresh session. Review against `docs/REVIEW.md`, then fix the Important findings. | "Review this branch against main with docs/REVIEW.md. Report only, skip style." | `Deploy: review fixes` |
| Deploy (improve) | Follow `docs/IMPROVE.md`. Add lessons to the lessons file. | "Follow docs/IMPROVE.md for this change. Leave the commits to me." | `Deploy: harness improved` |
| Deploy (CI and merge) | Push to the fork and wait for green CI. Fix CI failures at their root cause. Then merge into `main` and delete the branch. | "The CI run failed with this error: [error]. Find the root cause, fix it and run npm run check. Leave the commits to me." | `Deploy: CI fix` if needed, then the merge |
| Maintain | Use the app. Record what you notice as ideas, one line each. | "Here's what I noticed using the app: [notes]. Add these to docs/STATUS.md under Ideas for later, one line each." | `Maintain: ideas for later` |

### 4.3 Recommendation review record

Fill this in when the recommendations in section 3 are reviewed.

| ID | Decision (accept / change / reject) | Notes | Done in (branch or commit) |
|---|---|---|---|
| HR-1.1 | | | |
| ... | | | |
| HR-6.1 | Reject | The owner: `docs/lessons_learned.md` is optional, and a standing file must work unchanged without it. Lessons stay a habit at the end of each stage. | practice 6, `harness` |
| HR-6.2 | Accept | The change log: `docs/IMPROVE.md`, step 3. | practice 6, `harness` |
| HR-6.3 | Accept | The numbers go in each change log line. | practice 6, `harness` |
| HR-6.4 | Accept | The whole-harness look: `docs/IMPROVE.md`, step 4. | practice 6, `harness` |
| HR-6.5 | Accept | "Keep `AGENTS.md` short": `docs/IMPROVE.md`, step 2. | practice 6, `harness` |

## Change log

| Date | Change |
|---|---|
| 2026-12-15 | First version: the starting point, the six practices with their steps, the recommendations HR-1.1 to HR-6.5, and the templates. |
| 2026-12-15 | Practice 1 done: the `harness` branch exists and gitleaks is installed. Practice 2 done: the docs are reorganized (see `docs/STATUS.md`). |
| 2026-12-15 | Practice 3: the coding and security standards, `docs/STANDARDS.md`, and an updated prompt for step 3b. It follows the owner's decisions: recommendations HR-3.1, HR-3.3, HR-3.4, HR-3.5 and HR-3.7 are built into the prompt. HR-3.6 changed: dependency scans run in CI and by `npm run audit`, not in `npm run check`. |
| 2026-12-15 | Practice 3 done: `npm run check` committed (see `docs/STATUS.md`). Practice 4: an updated prompt for step 4a, with the reasons for each change. It builds on step 3b's scripts and brings in HR-4.1 to HR-4.4. Following the owner's choices, the `.env` hook blocks shell commands that read or write `.env` but allows ones that only name it, and no hook blocks `--no-verify`, since CI will catch skipped hooks. |
| 2026-12-15 | Practice 4, step 4a done: the hooks committed (see `docs/STATUS.md`). Step 4b, named "Feedback in the loop: CI": an updated prompt with the reasons for each change. It builds on step 3b's scripts and brings in HR-1.8 and HR-4.5 to HR-4.8: pinned actions and gitleaks, least privilege, locked installs, caches, and a run in a clean copy before the first push. |
| 2026-12-15 | Practice 4, step 4b built, and step 4c added: the dependency scan and SAST (CodeQL) in CI, with the reasons they're in CI and not in a hook. They carry out decisions 3 and 5 in `docs/STANDARDS.md`. Both ran green on GitHub the same day: "CI" in 3 minutes 28 seconds, "Security scans" in 1 minute 11 seconds. |
| 2026-12-16 | Practice 5 done: a fake key and four other flaws tested on `make-it-fail`, with what each layer caught. The branch is deleted in both places. CodeQL's first three findings in our own code are fixed. |
| 2026-12-16 | Step 4c: CodeQL now fails the run on high and critical findings, after its first three were fixed and confirmed closed. Proved on GitHub with a planted flaw. GAP-10 closed. |
| 2026-12-16 | HR-1.3 applied: the Playwright MCP server is pinned to an exact version in `.mcp.json`, with a test. |
| 2026-12-16 | GAP-03 closed: uv pinned in both workflows, replacing the "latest uv" in step 4b's prompt, and an exception for the `frontend-design` plugin. HR-1.4 applied: the `.env` guard and the shared deny list now cover private keys and the database. `Read(./.env.*)` isn't in the deny list, because a deny rule can't leave out `.env.example`; the hook covers those files. The live test comes later. |
| 2026-12-16 | Practice 6: `docs/IMPROVE.md` with the improvement step, the line in `AGENTS.md`, and its first run on the harness change. The exact prompt and its reasons are in practice 6. HR-6.2 to HR-6.5 are folded into the file; HR-6.1 was turned down by the owner. |
