---
name: subagents
description: Delegate work to isolated Pi, Claude Code, or Codex subagents. Use when the user explicitly asks to use subagents.
---

# Subagents

Each subagent is headless, has its own context window, cannot see the parent conversation, cannot ask the user, and cannot spawn subagents or workflows. Give every child a self-contained prompt with paths, constraints, and the expected report.

## Pi Harness

**Harness:** `pi`
**Prompt nicknames:** “pi”, “pi agent”, “pi subagent”
**Best default:** Use the harness selected by the caller. The registry
routes `scout/fast` and `coder` up to `standard` to the local Qwen daily driver, and
`deep` work to the approved OpenRouter frontier models. Pi inherits the parent model
and thinking level when no registry binding or explicit override applies.

Use only the selected model or the authorized registry binding; availability in a model list does not authorize a switch.

Pi can use any model shown by `pi --list-models`. A concrete Pi model override must
use `provider/model-id`; a bare model id only works when unambiguous.

**Thinking budgets:** `off`, `minimal`, `low`, `medium`, `high`, `xhigh`, `max`. These map directly to pi thinking levels.

## Claude Code Harness

**Harness:** `claude`
**Prompt nicknames:** “claude”, “Claude Code”, “claude agent”, “claude subagent”, "cc"
**Model routing:** Supply `role` and `tier`. The registry preserves the selected Claude model and effort unless an explicit override is authorized.

**Thinking budgets:** `off`, `minimal`, `low`, `medium`, `high`, `xhigh`, `max`. The extension maps these to Claude thinking-token budgets: 0, 1,024, 4,096, 10,000, 16,000, 32,000, and 63,999 tokens respectively.

Requires Claude Code to be installed and authenticated.

## Codex Harness

**Harness:** `codex`
**Prompt nicknames:** “codex”, “Codex CLI”, “codex agent”, “codex subagent”
**Model routing:** Supply `role` and `tier`. The registry preserves the selected Codex model and effort unless an explicit override is authorized.

**Thinking budgets accepted by the extension:** `off`, `minimal`, `low`, `medium`, `high`, `xhigh`, `max`. Codex maps these to the nearest effort supported by the selected model; `off`/`minimal` become `minimal`, while `max` becomes the highest extension-supported Codex effort.

Requires the Codex CLI to be installed and authenticated.

## Spawn and Manage

Choose the child's role and tier before spawning it. Call `subagent_spawn` with a
complete prompt, short `name`, chosen `harness`, `role`, `tier`, and optional
`working_dir`. This generic tool requires the caller to select a harness; it does not select one per user prompt.
Every reviewer must include `review_of_harness`. When the author ran through Pi or
another hybrid/inherited harness, also include the resolved
`review_of_provider_family`. The spawn boundary rejects review by the author provider
family. Reviewer model and reasoning overrides are rejected. For other roles, use
`model` or `reasoning_effort` only for an explicit user override. At most four
subagents run concurrently.

- `subagent_check({ id })`: peek without blocking.
- `subagent_list()`: list all runs.
- `subagent_wait({ ids })`: block only when results are required to proceed.
- `subagent_cancel({ ids })`: stop runs while preserving partial transcripts.
- `/subagents`: inspect or take over a run interactively.

Results return automatically. After spawning, continue useful parent work instead of immediately waiting.
