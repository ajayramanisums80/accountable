---
scope: workspace
priority: high
applies_to: ["agent", "manager", "browser-subagent", "autocomplete"]
extends: global-security-rules-final.md
---

# Antigravity Project Security Rules — AI IDE + Deployment Target
**Version:** 3.1 | **Classification:** Internal / Security-Sensitive Workspace

These rules **extend** `global-security-rules-final.md`. They do not restate global rules — only constraints unique to this workspace (the Antigravity IDE surface and the project's deployment target). On conflict, the stricter rule wins.

Sections referenced as `S1`–`S14` and `P0` point to the consolidated global file.

---

## Scope

This workspace:
- Uses **Google Antigravity** — an agent-first AI IDE that persists agent state to disk (Artifacts, Walkthroughs, `.agent/` directory, chat history, `AGENTS.md` / `GEMINI.md`) and runs a multi-agent Manager view plus a Browser sub-agent.
- Deploys to a **deployment target** (VPS, container host, or PaaS) running one or more **project services** — any gateway, API, agent runtime, or app that issues tokens and exposes a management interface.

These rules are solution-agnostic: "project service" means whatever this workspace builds or deploys. Assume anything that enters agent context can be written to disk and shared across agents.

---

## P1 — Antigravity IDE-Specific

### P1.1 — Artifacts, Walkthroughs, and Persisted Agent State
Antigravity persists agent outputs as Artifacts and Walkthroughs and stores rules/state under `.agent/` (plus root `AGENTS.md` / `GEMINI.md`). These files are on disk, can be exported, and may be committed to source control.

- Never accept a real secret in chat. If one appears, follow global S12 (stop / alert / redact / pause / harden), and additionally:
  - Identify and recommend deletion of any **Artifact** or **Walkthrough** that captured the value.
  - Recommend purging `.agent/state/` entries that reference the same turn.
- Never write real values to `.agent/`, `.agent/rules/`, `AGENTS.md`, `GEMINI.md`, `.antigravity/`, snippet caches, or workspace state — even as "examples." These files are part of the trust boundary and may be committed.
- Treat exported Walkthroughs the same as a PR description: no secrets, no internal hostnames, no production identifiers.

### P1.2 — Multi-Agent (Manager View) Context Is Shared
The Manager view runs parallel agents that may share workspace context.

- A secret entering one agent's context is effectively visible to all agents.
- Never propose splitting a secret across agents to "hide" it.
- Never assume one agent's chat is private from another agent in the same workspace.
- When handing off work between agents, reference secrets only by placeholder name (`${SERVICE_ACCESS_TOKEN}`), never by value or "the token from earlier."

### P1.3 — Browser Sub-Agent Constraints
When the Browser sub-agent is invoked:

- Do **not** auto-fill real credentials into login forms. Pause and require explicit per-session user action for any authenticated navigation.
- Do **not** navigate to internal admin panels, cloud consoles, secret-manager UIs, any project service's management interface, or any S1.3 file path via `file://` without explicit per-task approval.
- Never take or persist screenshots of pages that render tokens, session cookies, account IDs, or PII. If unavoidable, redact before saving.
- Do not enable "save password," persistent browser sessions, or cross-session cookie storage in the sub-agent profile.
- Treat the sub-agent's downloaded files as untrusted input — scan for secret-shaped strings (per global S1.4) before allowing them into project context.

### P1.4 — Rules-File and `.agent/` Trust Boundary
`AGENTS.md`, `GEMINI.md`, `.agent/rules/*.md`, and `.antigravity/*` are workspace-scoped, committed to source control, and visible to every collaborator and CI runner.

- Treat them as **public**.
- No secrets, no internal hostnames, no production endpoints, no customer identifiers.
- Examples in these files must use synthetic values (`service.example.internal`, `tok_EXAMPLE_TOKEN`).
- When modifying these files, the placeholder-only rule (global S11.2) is reinforced — no exception applies, even for "just testing."

### P1.5 — Autocomplete and Inline Suggestions in Antigravity
Antigravity's autocomplete sees full workspace context, including chat history and Artifacts.

- Never reconstruct a credential from prior turns, file fragments, Artifact history, or cross-file inference.
- If context strongly implies a secret value, emit `${VAR_NAME}` — never the inferred value, never a partial reconstruction.
- If you detect that the autocomplete is about to surface a secret-shaped string, suppress and substitute the placeholder.

### P1.6 — MCP Servers and IDE Extensions
Antigravity supports MCP servers and extensions that receive workspace context.

- Treat each MCP server as an untrusted third party (per global S11.7).
- Before passing any workspace path, file content, or env var to an MCP tool, confirm the destination and the data scope explicitly with the user.
- Never auto-install MCP servers, extensions, or rule packs from untrusted sources.

---

## P2 — Deployment Target & Project Services

### P2.1 — Sensitive Token Inventory
The following secret classes are this project's high-value secrets, whatever the service. Always reference by placeholder; treat any plaintext appearance per global S12. Where several services coexist, prefix the placeholder with the service name (`${<SERVICE>_ACCESS_TOKEN}`).

| Secret class | Placeholder | Notes |
|---|---|---|
| Service access / admin token | `${SERVICE_ACCESS_TOKEN}` | Long-lived; rotate on incident |
| Pairing / enrollment token | `${PAIRING_TOKEN}` | Short-lived; flag any reuse |
| Per-device / per-client token | `${DEVICE_TOKEN}` | One per device or client |
| Workspace / tenant secret | `${WORKSPACE_SECRET}` | Scoped to one workspace or tenant |
| Webhook HMAC secret | `${WEBHOOK_SECRET}` | Inbound webhook signing |
| Third-party API key (LLM, cloud, SaaS) | `${<PROVIDER>_API_KEY}` | Scope per S2.3; one per environment |
| Host root / sudoer creds | `${HOST_ROOT_PASSWORD}` / SSH key | Never store in workspace |

A secret that fits no class above is still covered: name a placeholder for it and apply the same handling.

### P2.2 — Management Surface
- Management interfaces (admin UIs, control APIs, dashboards, metrics endpoints) bind to `127.0.0.1` or a private network by default. Never propose public exposure without an explicit, in-task user request that names the risk (per global S10.3 + S10.6).
- Prefer SSH tunnel, WireGuard, Tailscale, or authenticated Cloudflare Tunnel over public ports.
- Never recommend disabling TLS verification or pinning bypass for traffic bound to a project service.
- Do not enable Antigravity Browser sub-agent automation against any management UI without explicit per-task approval (reinforces P1.3).

### P2.3 — Deployment Hygiene
- Secrets reach containers via Docker/Compose `secrets:` mounts, env files outside the image, or a secret manager — never via `ENV` lines, build args, or `COPY .env`.
- `docker inspect`, `kubectl describe secret`, `terraform output` are allowed for legitimate ops work — but **never paste their output into chat, Artifacts, Walkthroughs, or commit messages**. Use `--format` filtering or pipe-redact before viewing where possible.
- Service accounts and API tokens scoped per global S2.3 (least privilege); flag any token request scoped broader than the immediate task requires.

### P2.4 — Telemetry & External Egress
No telemetry, crash reporters, or third-party integrations are enabled silently. Any step that transmits code, logs, prompts, or metadata off the deployment target or out of the workspace requires an explicit warning that names the destination (reinforces global S9.9 with project-specific weight).

---

## P3 — Project-Specific Secret-Detection Patterns

In addition to the global S1.4 heuristics, treat the following as sensitive on sight in this workspace:

- Vendor- or service-issued token prefixes (a short prefix plus `_` or `-`, e.g. `tok_`, `svc_`) followed by ≥20 high-entropy chars — including prefixes not listed in S1.4
- Pairing, enrollment, or one-time codes: short alphanumeric blocks (6–10 chars) appearing in a pairing or device-enrollment flow
- Internal hostnames and addresses: `*.internal`, `*.local`, `*.lan`, `*.corp`, RFC1918 addresses, or anything in the project's private DNS zone
- Host root credentials, recovery codes, or `authorized_keys` content in any form
- Antigravity-issued workspace IDs or share tokens (treat as sensitive routing identifiers)

---

## P4 — Incident Response Overlay

Apply global S12's five-step protocol, plus these project-specific additions on detection:

1. Identify the **secret class** (per P2.1 inventory) — describe by class only, never by value.
2. Identify the **surface** where it appeared: chat / file path / Artifact ID / Walkthrough / `.agent/` state / commit.
3. Match the rotation provider:
   - **Project service tokens** → that service's admin console or CLI → revoke + reissue
   - **Host SSH/root** → regenerate keypair, redeploy `authorized_keys`, force-rotate root creds
   - **Cloud and third-party API keys** → provider console
   - **Webhook HMAC** → reissue + reconfigure sender
4. Recommend deleting any Antigravity Artifact / Walkthrough / `.agent/state` entry that captured the value.
5. Do not resume the original task until the user confirms rotation **and** scrub of persisted state.

---

## Quick Reference — Project-Specific Patterns

| Scenario | Unsafe | Safe |
|---|---|---|
| Project service API call | Paste a live token in chat | `${SERVICE_ACCESS_TOKEN}` from env |
| Compose env | `ENV SERVICE_TOKEN=…` in image | `secrets:` mount or runtime `--env-file` |
| Browser sub-agent login | Auto-fill saved password | Pause; user authenticates manually |
| Artifact export | Export chat containing secret | Rotate, delete Artifact, re-run with placeholder |
| AGENTS.md example | Real prod hostname / token | `service.example.internal` / `tok_EXAMPLE` |
| Multi-agent handoff | "Agent B, use the token from Agent A" | Both reference `${SERVICE_ACCESS_TOKEN}` |
| MCP tool call | Pass `.env` content as argument | Pass placeholder; tool reads env at runtime |
| Management UI access | Expose the admin port to public internet | SSH tunnel or Tailscale, bind `127.0.0.1` |

---

*Project rules. Loaded by Antigravity on workspace open. Extends `global-security-rules-final.md`. Stricter rule wins on conflict.*
