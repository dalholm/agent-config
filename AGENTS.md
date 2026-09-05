# Working agreements

- Answer questions directly. Complete clear tasks in the current session and
  selected harness/model; no mandatory router, role announcement, or document chain.
- Match planning to uncertainty, scope, and risk. Small changes proceed directly;
  substantial work benefits from a plan. Use the governed workflow only when the
  user or project requires it, not because an investigation touches another file.
- Continue within the authorized scope. Reuse decisions and approvals already given.
  Ask when a missing decision materially affects correctness, scope, or authority.
- Preserve unrelated local changes. Keep edits focused on the requested outcome.
- Use vertical TDD for behavior changes. For documentation/configuration, use the
  nearest meaningful check. Review the final diff, run relevant verification, and
  report evidence and remaining limitations accurately.
- Use skills for their specific capability. Delegate a bounded task only when it
  adds clear value and the harness supports it. Helpers do not imply more helpers,
  provider switching, or a required sequence of review stages.
- Follow project instructions. Read project context when needed; do not load every
  reference or search the vault for a self-contained question.
- Reply concisely in Swedish. Write code and technical documents in English unless
  the project establishes another convention.

# Authority

`safety-policy.json` (installed at `~/.config/agent-config/safety-policy.json`) is
this setup's machine-readable safety authority. Use `agent-safety decide` if an
operation's authority is unclear. Model choice, skills, and delegation never grant
permission. Preserve project-specific safety requirements and exact operation grants.

# Conditional references

These are available through `~/.config/agent-config/docs/` after installation;
when working in this repository, use `docs/` instead. Load only the relevant file:

- `workflows/model-routing.md`: explicitly selected standalone Pi/routed execution
  or strict cross-provider review. Native sessions and native helpers keep their
  selected/inherited model without invoking the external resolver.
- `workflows/governed-development.md`: user-selected or project-required staged
  delivery and safeguards for headless autonomous execution.
- `project-context.md`: project/vault locations and where durable decisions belong.

Within system/developer constraints, follow the explicit current request, then
project/standing user instructions, then applicable skills. Orca is retired from
this setup: do not launch it or require its worktrees, CLI, or task lifecycle.
