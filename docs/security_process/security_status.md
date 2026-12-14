# Security process: status

This file tracks the work of building the security process in this folder. It belongs to this folder's own development: when you copy the process into another project, leave this file out.

Last updated: 2026-12-14. Status: **parked**. The process is drafted and waiting for a detailed review. Work resumes after the Accountable project finishes its Maintain stage.

## Current state

### Done

- **The overview:** `security_technical_process.md` maps 16 activities to the six stages (Plan, Design, Build, Test, Deploy, Maintain). For each activity it gives the stage, how it's done, where it's defined, its deliverables and its owner. It also includes:
  - the ready-to-paste AGENTS.md block, with a table by stage;
  - the snippets for the spec, plan and status file;
  - the recurring Maintain work, training, retiring a system, the roles, and the standards list.
- **The activities requested (1 to 9),** one file each:

  | # | File |
  |---|---|
  | 1 | security_requirements.md |
  | 2 | secure_coding_standards.md |
  | 3 | architecture_principles.md |
  | 4 | security_architecture_principles.md |
  | 5 | architecture_hld.md, architecture_lld.md, security_architecture_hld.md, security_architecture_lld.md (four separate documents) |
  | 6 | threat_model.md |
  | 7 | sca_and_secrets_scanning.md |
  | 8 | penetration_testing.md |
  | 9 | logging_requirements.md |

- **The activities added on recommendation (10 to 16):**

  | # | File | Why it was added |
  |---|---|---|
  | 10 | security_verification.md | Ties everything together: a traceability matrix, gates G1 to G6, and the final verification report with sign-off |
  | 11 | privacy_impact_assessment.md | A GDPR-style DPIA, separate from the threat model |
  | 12 | vulnerability_and_incident_management.md | One vulnerability register, `security.txt`, runbooks, incident reviews |
  | 13 | pipeline_and_infrastructure_security.md | CI/CD, environments, hosting, access reviews, backups and restore tests |
  | 14 | third_party_risk.md | Suppliers and AI providers |
  | 15 | ai_agent_governance.md | Rules for the AI agents that build, review and test the system |
  | 16 | security_test_plan.md | Abuse-case tests that run with the normal test suite |

- **The checks run:** no links between the files are broken, including links to sections, and there are no emojis. Nothing in the files is specific to Accountable.

### Decisions made

- The process works for any project. Project details are `[Project: ...]` placeholders. Company policy items are `[To be filled by the organization: ...]` placeholders, with a field for the policy reference.
- There are two folders:
  - `docs/security_process/` holds the process and templates, read but not edited by projects;
  - `docs/security/` holds each project's filled-in documents.
- Item IDs (SR-, SC-, T-, ST- and the others) link everything into one traceability matrix in security_verification.md.
- No existing project file was changed for this work. That includes AGENTS.md, STATUS.md, the spec, the plan, lessons_learned.md and the README.

### Not done yet

- [ ] A detailed review of each file, and its feedback applied.
- [ ] A lesson about the security process added to `docs/lessons_learned.md`, which was held back because existing files were left alone.
- [ ] A note added to the Accountable `STATUS.md`. Agreed for after the Maintain stage.
- [ ] The process applied to Accountable, if wanted: create `docs/security/`, add the AGENTS.md Security section, and fill in the templates.
- [ ] Nothing about this process is committed yet. The folder is untracked in git.

### Open questions to settle during the review

- Should the company placeholders get suggested default values, such as fix times and review periods, or stay blank?
- Is the ASVS level guidance (L1, L2, L3) right for the company's systems?
- Which scanning and SAST tools has the company approved?
- When does the company require an independent penetration test, on top of the AI-assisted one?
- Should this process be kept somewhere else, such as a shared repository or template, so other projects can copy it?

## Prompts to use when you come back

### Prompt A: give feedback on the process

Copy this, then add your feedback under it.

```text
Resume the security process work. Read docs/security_process/security_status.md and
docs/security_process/security_technical_process.md first.

Rules:
- The process stays project-agnostic: use [Project: ...] and
  [To be filled by the organization: ...] placeholders, no project specifics.
- Change only files in docs/security_process/. Don't change any other project
  file (AGENTS.md, STATUS.md, spec, plan, lessons_learned, README) unless I ask.
- Keep IDs, cross-links, gates and the traceability matrix consistent across files
  when you change one file.
- Down-to-earth language, no emojis.

My feedback, by file:

<file name>
- <point>
- <point>

<file name>
- <point>

General feedback (applies to all files):
- <point>

Answers to the open questions in security_status.md:
- <answer>

After applying the feedback: check links and anchors, update
security_status.md (what changed, what's still open), and summarise the changes.
Ask me before anything you're unsure about.
```

### Prompt B: apply the process to a project (Accountable or any other)

Use this only after the process review is finished.

```text
Apply the security process in docs/security_process/ to this project.
Read docs/security_process/security_status.md and security_technical_process.md first.

- Create docs/security/ and fill in each activity's template for this project,
  from the code, docs/spec.md, docs/plan.md and docs/security_fix.md.
- Leave every company item as [To be filled by the organization: ...]; don't guess.
- Add the Security section from security_technical_process.md to AGENTS.md.
- Add a note to docs/STATUS.md and a lesson to docs/lessons_learned.md.
- Start the traceability matrix and run gate G1 (Plan); report what passes and
  what is open. Stop there and show me before going on to the later gates.
- Run npm test before calling it finished.
```

## Change log

| Date | Change |
|---|---|
| 2026-12-14 | Process drafted: 16 activities, the overview and this status file. Parked for review until Accountable finishes its Maintain stage. |
