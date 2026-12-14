# 13. Pipeline, infrastructure and hosting security

This activity covers the systems around the code: source control, the CI/CD pipeline, the environments, the hosts and containers, the cloud settings, and the backups. An attacker who controls the pipeline or the hosting can ship anything, so these need the same care as the application.

## At a glance

| | |
|---|---|
| **Main stage** | Design (environments, pipeline, hosting and baseline decided) |
| **Also used in** | Build (pipeline and infrastructure built as code and scanned); Deploy (production settings checked before go-live); Maintain (patching, drift checks, access reviews, restore tests) |
| **Owner** | [To be filled by the organization: role, usually the tech lead with operations or platform] |
| **Approver** | [To be filled by the organization: role] |
| **Deliverables** | `docs/security/pipeline_and_infrastructure_security.md` (baseline and records); pipeline, infrastructure-as-code and hardening configuration in the repository; access review records; restore test records |
| **Referenced from** | security_architecture_hld.md (sections 5, 9, 10, 11), security_architecture_lld.md (sections 3.9, 3.10, 3.12, 3.13), security_verification.md (G2, G3, G5) and the project's AGENTS.md |

## Standards it draws on

| Source | What to take from it |
|---|---|
| NIST SSDF (SP 800-218) | PO.3 (supporting toolchains), PO.5 (secure development environments), PS.1 to PS.3 (protect code, verify release integrity, archive releases) |
| NIST SP 800-204D | Software supply chain security in DevSecOps CI/CD pipelines |
| OWASP Top 10 CI/CD Security Risks | The main pipeline risks: flow control, identity and access, dependency chain, poisoned pipeline execution, credential hygiene and others |
| SLSA | Build integrity and provenance levels |
| CIS Benchmarks, CIS Software Supply Chain Security Guide | Hardening baselines for operating systems, containers, cloud accounts and pipelines |
| NIST SP 800-190 | Container security |
| ISO/IEC 27001:2022 Annex A | 5.18 (access rights and reviews), 8.2 (privileged access), 8.9 (configuration), 8.13 (backup), 8.14 (redundancy), 8.19 (software on operational systems), 8.20 to 8.22 (network), 8.31 (separate environments), 8.32 (change management) |
| Cloud provider security benchmarks, CSA Cloud Controls Matrix | Cloud configuration |
| Company hosting, hardening and backup standards | [To be filled by the organization: references] |

## Areas and baseline controls

Keep the controls that apply and record the rest as "N/A" with a reason. Controls that the security LLD covers in detail get an SC- ID there.

### 1. Source control
- No direct pushes to the main branch. Changes go through reviewed pull requests with the required checks: tests, scans and SAST.
- MFA for every account with access. Least-privilege repository roles.
- Signed commits or tags: [To be filled by the organization: required?]
- Secret scanning with push protection switched on.
- Changes to the pipeline files, CODEOWNERS and agent configuration (AGENTS.md, agent settings) need a review from [To be filled by the organization: role].

### 2. CI/CD pipeline
- The pipeline is defined as code, reviewed like code, and runs the gate checks (G3 and G4).
- Third-party pipeline actions and plugins are pinned to a commit hash, not a moving tag.
- Pipeline tokens get the least permissions needed, read-only by default.
- The pipeline uses short-lived credentials (OIDC federation to the cloud) instead of stored long-lived keys.
- Secrets are scoped to the environment that needs them. Builds of outside pull requests get no secrets.
- Runners are short-lived, or cleaned between jobs.
- Release artefacts are signed and carry provenance ([To be filled by the organization: SLSA level target]).
- Production deployments need [To be filled by the organization: approval rule] through environment protection.

### 3. Environments
- Development, test and production are separate (accounts, projects or subscriptions), with separate credentials.
- No production data in development or test without [To be filled by the organization: approval and masking rules].
- The pen test environment matches production's configuration.

### 4. Infrastructure as code
- All infrastructure is defined as code and changed only through the pipeline.
- Infrastructure-as-code files are scanned (for example with Checkov or `trivy config`) and reviewed.
- The infrastructure state is encrypted and access to it is restricted.

### 5. Hosts and containers
- Hardened to [To be filled by the organization: baseline, for example CIS Level 1].
- Minimal base images from approved sources, rebuilt regularly and scanned (7).
- Containers run as non-root, with a read-only file system where possible and only the capabilities they need.
- Operating system and runtime patches applied within [To be filled by the organization: patch window].

### 6. Cloud configuration
- Least-privilege roles for people and services, with no wildcard admin roles in daily use.
- Cloud audit logging on, and sent to the central log store (9).
- Storage and databases are not public unless designed to be. Encryption at rest is on.
- A configuration check (CSPM) runs every [To be filled by the organization: frequency].

### 7. Network
As designed in the security HLD:
- only the needed ports are exposed;
- TLS at the edge;
- internal services are not reachable from the internet;
- outbound traffic is limited where possible.

### 8. Access reviews
- Review who has access to the repository, the pipeline, each environment, the secret store and the cloud account every [To be filled by the organization: period].
- Remove access for leavers within [To be filled by the organization: time].
- Emergency ("break-glass") accounts are kept sealed. Every use is logged and reviewed.

### 9. Backup and recovery
- Backups every [To be filled by the organization: period]. They're encrypted, stored apart from production, with at least one copy that can't be changed or deleted.
- Recovery targets: RTO [To be filled by the organization], RPO [To be filled by the organization].
- A restore is tested every [To be filled by the organization: period]. The restored copy is checked as complete and working.

### 10. Drift and change
- The live configuration is compared with the code every [To be filled by the organization: frequency]. Differences are investigated.
- Changes to production follow [To be filled by the organization: change management process].

## How to do it

1. **Design:** fill in the baseline in the template, and agree the environments, the pipeline flow and the hosting. Reflect them in the HLDs.
2. **Build:** write the pipeline and infrastructure as code. Turn on the scans and protections. Record each control with its SC- ID in the security LLD.
3. **Deploy:** before go-live, check the production configuration against the baseline. Do the first restore test. Record both as evidence for G5.
4. **Maintain:** run the recurring checks in the records section, and keep the dates there.

## Template

~~~~markdown
# Pipeline, infrastructure and hosting security: [Project: name]

| Version | Date | Owner | Approved by |
|---|---|---|---|
| [Version] | [Date] | [Owner] | [To be filled by the organization] |

Hosting: [Project: where it runs]
Company standards: [To be filled by the organization: hosting, hardening and backup references]

## 1. Baseline
| Area | Control | Applies? | How it's done | SC- ID | Checked by (tool or review) | Status |
|---|---|---|---|---|---|---|
| Source control | | | | | | |
| CI/CD pipeline | | | | | | |
| Environments | | | | | | |
| Infrastructure as code | | | | | | |
| Hosts and containers | | | | | | |
| Cloud configuration | | | | | | |
| Network | | | | | | |
| Access reviews | | | | | | |
| Backup and recovery | | | | | | |
| Drift and change | | | | | | |

## 2. Environments
| Environment | Account or project | Who has access | Data allowed | Deploys from |
|---|---|---|---|---|

## 3. Records
### 3.1 Access reviews
| Date | Scope | Reviewer | Accounts removed or changed |
|---|---|---|---|

### 3.2 Restore tests
| Date | Backup tested | Time to restore | Complete and working? | Issues |
|---|---|---|---|---|

### 3.3 Drift checks and configuration scans
| Date | Tool | Findings | Actions |
|---|---|---|---|

### 3.4 Patching
| Date | Component | Version change | Notes |
|---|---|---|---|

## 4. Change log
| Version | Date | Change | By |
|---|---|---|---|
~~~~

## Done when

- [ ] Every baseline control is in place, or recorded as "N/A" with a reason.
- [ ] The pipeline enforces the gate checks, and production deployments need approval.
- [ ] The production configuration was checked against the baseline before go-live.
- [ ] The first restore test passed.
- [ ] The first access review is recorded.

## Keeping it current

Run the recurring checks on their schedules. Update the baseline when the hosting, the pipeline or the company standards change, and after any incident involving the pipeline or the infrastructure.
