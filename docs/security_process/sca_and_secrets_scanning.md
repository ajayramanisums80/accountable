# 7. SCA, secret and hard-coded key scanning

These scans look for known vulnerabilities and licence problems in third-party packages (software composition analysis, SCA). They also look for secrets, keys and passwords that have ended up in the code, the git history or the build output. The scans run automatically at several points, so a problem is caught before it ships and again when a new vulnerability is published later.

## At a glance

| | |
|---|---|
| **Main stage** | Build: on the developer's machine, before each commit |
| **Also used in** | Test (a gate in the test command and CI); Deploy (a release gate, with the SBOM published); Maintain (scheduled scans and alerts for new vulnerabilities) |
| **Owner** | [To be filled by the organization: role, usually the security champion] |
| **Who fixes findings** | The development team, within the times in [Fix times](#fix-times) |
| **Deliverables** | Scan configuration and pre-commit hooks in the repository, scan reports for each release, the SBOM, and an exceptions register. Findings go in the single vulnerability register (VULN-) in vulnerability_and_incident_management.md. |
| **Referenced from** | The project's AGENTS.md (the scan command and the rule on secrets), the plan's Build and Test stages, and the release gate |

## Standards it draws on

| Source | What to take from it |
|---|---|
| OWASP Top 10, the vulnerable components and supply chain risks | Why dependency scanning is needed |
| NIST SSDF (SP 800-218) | PW.4: reuse well-secured software. PS.1: protect the code from unauthorised access and tampering. PS.3: archive each release with its provenance. RV.1: find vulnerabilities on an ongoing basis. |
| NIST SP 800-161 Rev. 1 | Supply chain risk management |
| ISO/IEC 27001:2022 Annex A | 5.21 (ICT supply chain), 8.4 (access to source code), 8.8 (technical vulnerabilities), 8.28 (secure coding) |
| CWE-798 (hard-coded credentials), CWE-1104 (unmaintained third-party components) | The weaknesses being scanned for |
| CVSS, the CISA Known Exploited Vulnerabilities (KEV) catalogue, EPSS | Rating findings and choosing what to fix first |
| CycloneDX or SPDX | The SBOM format |
| SLSA, OpenSSF Scorecard | Build integrity, and judging the health of a dependency |
| Company vulnerability management policy | [To be filled by the organization: reference and fix times] |
| Company open-source and licence policy | [To be filled by the organization: allowed and banned licences] |

## What is scanned

| Scan | Looks for | Where |
|---|---|---|
| SCA (dependencies) | Known vulnerabilities (CVEs), banned licences, packages that are abandoned or look-alikes | Lock files and manifests for each package manager; container images |
| Secrets in files | API keys, tokens, passwords, private keys, connection strings | Working tree, including config, tests, docs and notebooks |
| Secrets in new commits | The same, in staged and new commits | Pre-commit hook and each pull request |
| Secrets in history | The same, in every past commit and branch | Full git history, once at adoption and then on a schedule |
| Secrets in build output | The same, in bundles and images | Front-end bundles, built packages, container images |
| SBOM | A complete list of components and versions | Each release |

Related scans, covered by other activities:
- SAST (secure_coding_standards.md);
- infrastructure-as-code and container configuration scans (Checkov or Trivy config);
- DAST (penetration_testing.md).

## Tools (examples)

Pick the tools the company has approved: [To be filled by the organization: approved tools].

| Purpose | Tool | Example command |
|---|---|---|
| Node.js dependencies | npm audit | `npm audit --audit-level=high` |
| Python dependencies (uv project) | pip-audit | `uv run --with pip-audit pip-audit` |
| Any ecosystem | OSV-Scanner | `osv-scanner scan source -r .` |
| Any ecosystem, plus containers and IaC | Trivy | `trivy fs .` and `trivy image <image>` |
| Any ecosystem | Grype | `grype dir:.` |
| SBOM | Syft | `syft dir:. -o cyclonedx-json > sbom.cdx.json` |
| Dependency update pull requests | Dependabot, Renovate | Configured in the repository |
| Secrets in files and history | Gitleaks | `gitleaks dir .` and `gitleaks git .` (older versions use `gitleaks detect`) |
| Secrets, with live checks of whether a key works | TruffleHog | `trufflehog git file://. --only-verified` |
| Secrets, keeping a baseline | detect-secrets | `detect-secrets scan > .secrets.baseline` |
| Secrets, on the hosting platform | GitHub secret scanning with push protection, or the equivalent | Repository settings |
| Commercial options | Snyk, Mend, Black Duck and others | [To be filled by the organization] |

Command flags change between versions. Check them against the version you install.

Run the secret scanners on the repository only. Don't point them at personal folders that hold real credentials.

### Pre-commit hook example

```yaml
# .pre-commit-config.yaml
repos:
  - repo: https://github.com/gitleaks/gitleaks
    rev: v8.x.x  # pin to the current release
    hooks:
      - id: gitleaks
```

## How to do it

1. **At adoption:**
   - Scan the full git history for secrets.
   - Treat every real secret found as compromised (see [When a secret is found](#when-a-secret-is-found)).
   - Make the first SBOM, and record existing dependency findings in the vulnerability register.
2. **Configure:**
   - Commit the scanner configuration and the pre-commit hook.
   - Add a single scan command to the project, such as `npm run scan` or `make scan`.
   - Add the SCA and secret scans to CI for every pull request.
   - Set the [Thresholds](#thresholds) so the build fails on a breach.
3. **Build stage:** developers, and AI agents through AGENTS.md, run the scan command before each commit. The pre-commit hook blocks secrets.
4. **Test stage:** the scan command is part of the test gate. A failing scan fails the build.
5. **Deploy stage:** the release pipeline runs the scans again on the exact release, makes the SBOM, and stores both with the release.
6. **Maintain stage:**
   - Run scheduled scans every [To be filled by the organization: frequency, for example daily].
   - Use automated dependency update pull requests.
   - Watch the advisories for the main dependencies.
   - Fix findings within the [Fix times](#fix-times).

## Thresholds

| Finding | Action |
|---|---|
| A verified or likely-real secret | Block the commit or build. Follow [When a secret is found](#when-a-secret-is-found). |
| A vulnerability listed in CISA KEV (known to be exploited) | Block. Fix at once. |
| Critical or high, with a fix available | Block, unless an approved exception covers it |
| Critical or high, with no fix yet | Record it. Add a mitigation or compensating control. Review weekly. |
| Medium or low | Record it, and fix within the policy time |
| Banned licence | Block |
| Abandoned or look-alike package | Review before merge |

[To be filled by the organization: confirm or replace these thresholds per the vulnerability management policy.]

## Fix times

| Severity | Fix within |
|---|---|
| Critical, or known exploited | [To be filled by the organization: for example 7 days] |
| High | [To be filled by the organization: for example 30 days] |
| Medium | [To be filled by the organization: for example 90 days] |
| Low | [To be filled by the organization: for example next planned update] |

## When a secret is found

Assume it has been seen. Removing it from the code or the history doesn't make it safe again.

1. **Revoke or rotate it first,** at the service that issued it.
2. **Check whether it was used:** look at the issuing service's access logs for activity since the commit.
3. **Remove it** from the code. Load it from the environment or the secret store instead.
4. **Clean the history** if the company requires it (`git filter-repo` or BFG), and tell everyone with a clone.
5. **Record it** as a security incident: [To be filled by the organization: incident process and who to tell].
6. **Add a rule** to the scanner, or a coding standard, if this kind of secret got past the existing checks.

## False positives and exceptions

- Mark a false positive in the scanner's own allow-list, such as `.gitleaksignore` or an inline comment, with the reason.
- Record each one in the exceptions register.
- A real vulnerability that can't be fixed yet goes in the exceptions register with:
  - the reason;
  - the compensating control;
  - the approver ([To be filled by the organization]);
  - an expiry date.
- Review the register every [To be filled by the organization: period].

## Template

~~~~markdown
# Dependency and secret scanning: [Project: name]

| Version | Date | Owner |
|---|---|---|
| [Version] | [Date] | [Owner] |

## 1. Setup
| Scan | Tool and version | Command | Runs in (pre-commit, test, CI, release, schedule) | Fails on |
|---|---|---|---|---|
| SCA: [ecosystem] | | | | |
| Secrets: files and commits | | | | |
| Secrets: full history | | | | |
| SBOM | | | | |

Scan command for AGENTS.md: [Project: command]
Approved tools: [To be filled by the organization]
Thresholds and fix times: [To be filled by the organization: vulnerability management policy reference]

## 2. Release scan record
| Release | Date | SCA result | Secret scan result | SBOM location | Gate passed? |
|---|---|---|---|---|---|

## 3. Findings
Scan findings are recorded in the vulnerability register (vulnerability_and_incident_management.md), so all vulnerabilities are tracked in one place. List here only the VULN- IDs that came from scans in each release.

| Release | VULN- IDs from scans | Open at release |
|---|---|---|

## 4. Exceptions register
| ID | Finding | Reason | Compensating control | Approved by | Expires |
|---|---|---|---|---|---|
| | | | | [To be filled by the organization] | |

## 5. Secret incidents
| Date | What was found | Rotated at | Used? | Incident reference |
|---|---|---|---|---|
~~~~

## Done when

- [ ] A full-history secret scan has been run and every finding handled.
- [ ] The SCA and secret scans run before commit, in the test command, in CI and in the release pipeline, and fail at the agreed thresholds.
- [ ] The SBOM is made for each release and stored with it.
- [ ] Scheduled scans and dependency update pull requests are switched on.
- [ ] Findings go in the vulnerability register, and the exceptions register exists and has an owner.
- [ ] AGENTS.md names the scan command.

## Keeping it current

Update the tools and thresholds when the company policy changes or the project adds a language or package manager. Check every [To be filled by the organization: period] that the scheduled scans are still running and their alerts reach someone.
