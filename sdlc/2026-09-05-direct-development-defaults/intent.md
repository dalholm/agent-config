# Direct development defaults and selective skill refresh

Date: 2026-09-05
Status: Approved by the user in conversation on 2026-09-05
Scope amendment: The user excluded Orca from future work in conversation on 2026-09-05.

## Problem

The shared agent configuration requires process selection, escalation, Pi routing,
staged artifacts, and multiple verification roles for ordinary development. These
requirements make small interactive tasks harder to complete directly, including
when the user has already selected a capable frontier model in Codex.

The policy is distributed across AGENTS.md, skills, review instructions, helper
prompts, installer expectations, routing tests, README documentation, and the
develop vault. Changing only AGENTS.md would leave contradictory instructions and
potentially reinstall the old behavior. The deprecated catalog contains useful
engineering skills alongside obsolete integrations and process assumptions.

## Desired outcome

- Ordinary interactive work stays in the current session and selected harness.
- Planning scales with uncertainty, scope, and risk. Routine investigation or
  touching another file does not automatically create a larger workflow.
- Tests, meaningful verification, focused diffs, and honest completion evidence
  remain expected. Reduced ceremony must not remove safety or correctness checks.
- Global instructions contain concise, durable working agreements. Project
  conventions and infrastructure facts live at their appropriate scope.
- Skills supply relevant expertise or explicitly chosen workflows. They do not
  silently start interviews, create tracker items, commit, or dispatch a chain.
- Orca is retired from the active workflow: no dispatch, CLI prerequisite,
  application-managed worktree requirement, or Orca task lifecycle.
- Pi routing remains usable independently when chosen. Its local/frontier bindings
  do not govern a user-selected Codex or Claude session.
- Separate verification and review are available when useful or required by a
  project, with the existing strict cross-provider lane retained for workflows
  that explicitly require it rather than imposed on every task.
- Long-running or governed work can retain approved plans and isolated worktrees;
  ordinary small changes do not require three separately approved documents.
- Installation, upgrades, and removal preserve unrelated configuration and do not
  leave obsolete repo-owned skills active or create duplicate skill discovery.

## Affected systems

Inspect and reconcile the complete relevant chain:

1. Shared AGENTS.md and harness entrypoints.
2. Active skills and selected material in deprecated/skills.
3. REVIEW.md and verifier/researcher/simplifier instructions.
4. model-routing.json, resolver/adapters, and Pi workflow/subagent prompts where
   their current behavior conflicts with direct interactive work.
5. install.sh, uninstall.sh, installed discovery paths, and migration behavior.
6. Shell tests, Pi tests, principle evals, and realistic skill activation cases.
7. README documentation and the relevant routing passages of develop/Develop/Infra.md.
8. Repo-owned Orca workflow references and discovery configuration, retiring active
   integration without deleting existing worktrees or historical records.

## Upstream skill refresh

Source: https://github.com/mattpocock/skills
Inspected revision: 3cca18b368ae95cdbdebbff572ccafa662551015 (2026-09-04).
The source was cloned for inspection; no upstream installer or script was run.

Evaluate a small coherent selection first: tdd, diagnosing-bugs, codebase-design,
grill-me/grilling, and selected specification/review helpers. Restore dependencies
only when the selected workflow needs them. Compare current upstream with local
adaptations, preserve licensing and provenance, and record deliberate changes.

Upstream already separates user-invoked orchestration from model-invoked skills.
Some procedures still require adaptation: implement commits automatically;
code-review assumes tracker configuration and parallel reviewers; grilling
delegates fact gathering. Do not import these as universal defaults.

## Constraints

- Preserve the main checkout's local pi/models.json changes and untracked
  pi/extensions/memory and pi/extensions/memory-mcp entries byte-for-byte.
- Implement in the isolated refactor/direct-development-defaults worktree, based
  on 6206c0b. Do not activate an unfinished policy through live global symlinks.
- Do not change model endpoints, credentials, installed runtimes, or safety grants
  as a side effect of simplifying instructions.
- Preserve useful non-Orca integrations; do not blanket-delete the deprecated
  catalog or install the entire upstream bundle. Do not uninstall the Orca app,
  delete its externally managed files, or modify existing worktrees as part of
  retiring its role in this configuration.
- Keep provider/model bindings in the registry and use actual harness-supported
  invocation metadata. A prose-only explicit-invocation promise is insufficient.
- Validate installation and migration with isolated home-directory fixtures.
- Preserve historical SDLC artifacts. The new workflow policy applies going forward.
- Source links and upstream pins describe inspected evidence, not a promise that
  every upstream instruction is suitable for this environment.

## Evidence and verification goals

Exercise direct questions, a small bug fix, configuration edits, a complex feature,
an explicitly requested interview, an explicitly requested review, and a standalone
Pi dispatch. Confirm no Orca dependency, appropriate skill activation, and absence of unwanted workflow
chaining. Distinguish static configuration checks from observed model behavior.

Verify fresh installation, upgrade from existing links, rerun idempotence,
uninstall, foreign-file preservation, and safety-policy behavior. For executable
behavior changes, witness a failing behavior test before implementing the fix.
Use a fresh findings-only verifier and independent review for this substantial
configuration revision before any live activation.

## Open decisions

- Final active skill selection and local adaptations will be specified after the
  intent is approved, based on the upstream dependency and invocation inventory.
- Define the native-session review path and the explicit strict-review path without
  weakening existing safety authority or silently selecting a paid provider.
- Determine the minimal installation migration needed from observed live links;
  installation must not reset unrelated permission or model preferences.

## Research basis

- https://learn.chatgpt.com/guides/best-practices
- https://code.claude.com/docs/en/best-practices
- https://claude.com/blog/the-new-rules-of-context-engineering-for-claude-5-generation-models
- https://cursor.com/docs/rules
- https://arxiv.org/abs/2602.11988 (revised 2026-06-23)
- https://arxiv.org/abs/2601.20404 (revised 2026-03-30)

These sources support concise scoped guidance and meaningful verification; the
studies report mixed effects, so local workflow behavior must be evaluated.
