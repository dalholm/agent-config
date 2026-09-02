---
name: model-routing
description: Select and bind a logical agent role and capability tier when dispatching subagents, workflow agents, reviews, or harness-specific model runs. Use at the spawn or orchestration boundary, not for ordinary direct answers.
---

# Model Routing

Keep task semantics independent from providers. Select a logical role and tier first;
resolve the concrete model only at the harness launch boundary.

## Ownership boundaries

- The calling agent chooses the next concrete step's `role` and `tier`.
- An orchestrator such as Orca owns decomposition, dependencies, worktrees, retries,
  scheduling, and parallelism.
- `model-routing.json` owns role/tier-to-model and profile bindings.
- The harness adapter calls the resolver and applies the returned binding at spawn.
- Skills describe how work is performed. They do not own model bindings.

Do not copy provider or model tables into prompts, skills, Orca workflows, or harness
configuration. Pass logical routing metadata across those seams instead.

## Roles

Choose the role for the next concrete step, not the entire conversation.

| Role | Use for |
|------|---------|
| `generalist` | Direct questions and ordinary mixed work |
| `scout` | Read-only repository discovery, code mapping, and test inventory |
| `researcher` | Gathering, verifying, and synthesizing sources |
| `coder` | Implementation, debugging, refactoring, and tests |
| `designer` | Product, UX, interface, and system design |
| `reviewer` | Independent verification of completed work |
| `orchestrator` | Splitting and coordinating multi-step work |

Selection priority:

1. Explicit user selection.
2. Workflow or task capability requirement.
3. Project override.
4. Parent-agent assignment.
5. The role table above.
6. `generalist` when no specialist role fits.

## Tiers

| Tier | Use for |
|------|---------|
| `fast` | Low-risk routine work where latency matters |
| `standard` | Normal implementation, research, and coordination |
| `deep` | Difficult, high-risk, architectural, or final-review work |

Start with the cheapest tier that can safely complete the step. Escalate when sources
conflict, stakes are high, synthesis is difficult, the first result is insufficient,
or the task is architectural or security-sensitive. Routine research is not
automatically deep. Mechanical implementation from a clear specification is normally
fast; integration and debugging are normally standard.

## Resolve the harness binding

The installed registry lives at `~/.config/agent-config/model-routing.json`. Inspect
its supported roles, tiers, presets, and harnesses with:

```sh
agent-model-route --list
```

Resolve before supplying an explicit child model:

```sh
agent-model-route --harness pi --role coder --tier standard
agent-model-route --harness pi --role researcher --tier deep
agent-model-route --harness pi --preset coder
agent-model-route --role scout --tier fast
agent-model-route --role reviewer --tier deep --review-of-harness pi --review-of-provider-family local
agent-model-route --role reviewer --tier deep --review-of-harness pi --review-of-provider-family moonshot
```

If the installed command is unavailable, read the repository's `model-routing.json`.
Do not invent a binding.

The registry supports four strategies:

- `explicit`: bind the logical route to a concrete provider, model, and reasoning
  effort.
- `preset`: select only a real isolated harness profile;
  do not manufacture unsupported role/tier combinations.
- `inherit`: retain the active harness model and reasoning. Never reinterpret inherit
  as permission to route through a paid provider.
- `hybrid`: use explicit local bindings for selected role/tier pairs and otherwise
  inherit the active harness model. Explicit hybrid bindings are validated as local
  providers, except the deep tier, which may escalate to an approved remote frontier
  provider. Pi uses this for the local Qwen workers and frontier escalation.

Orca owns automatic dispatch, and all work runs through the Pi harness. The local
`qwen36` daily driver on `spark` carries `scout/fast` and `coder` up to `standard`;
deep work escalates to the approved OpenRouter frontier models (Kimi for
implementation, GLM for research and design). Independent review resolves through
the registry's review lanes — Kimi reviews local- and GLM-authored work, GLM reviews
Kimi-authored work — so review always crosses provider families. Other harnesses
(claude, codex, gemini, opencode) are inert inherit stubs kept only for explicit
user choice. Generic spawn interfaces still require an explicit harness.

Explicit user model or profile selection takes precedence, followed by capability and
independence constraints, project overrides, the canonical registry binding, and then
a permitted inherited fallback.

## Child and review rules

- A parent supplies an explicit role and tier whenever the child interface supports
  them. The child does not infer its assignment from a vague title.
- A reviewer always uses `deep`, rejects model/reasoning overrides, and records both
  author harness and resolved provider family when the author harness is hybrid or
  inherited. Reviewer selection is keyed by provider family, not a static harness
  label.
- Record the requested role/tier, resolved target, and any fallback in run metadata or
  the result when the harness supports it.
- Every reviewer route must identify the author harness. The dispatch boundary must
  reject the author harness and provider, then select the configured independent
  frontier reviewer. Do not silently downgrade the requested review tier.
- Pi in-process workflows cannot provide independent review; use the cross-harness
  subagent boundary for review instead.
