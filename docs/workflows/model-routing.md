# Standalone model routing

Ordinary native sessions and their native helpers retain the selected model.
Do not call the resolver merely to answer a question, edit code, or make a plan.

For explicitly selected standalone Pi/routed execution, load the installed
`model-routing` skill (`~/.codex/skills/model-routing/SKILL.md`,
`~/.claude/skills/model-routing/SKILL.md`, or this repo's `skills/` copy).
The caller owns task scope and orchestration. The registry resolves role/tier
bindings only at dispatch; automaticRoutes is a lookup, not a per-prompt trigger.

The registry at `~/.config/agent-config/model-routing.json` contains the approved
provider/model bindings. It must not be duplicated in global prompts or skills.
Pi remains usable without any application-managed worktree or coordinator.

A strict reviewer uses `reviewer/deep`, names the author's actual harness/family,
and resolves to a different provider family. Native OpenAI authors use family
`openai` (including the `openai-codex` provider); Anthropic uses `anthropic`.
Use actual session provenance, never a model cache. Unknown provenance is a gap.

```sh
agent-model-route --harness pi --role coder --tier standard
agent-model-route --role reviewer --tier deep \
  --review-of-harness codex --review-of-provider-family openai
```

Resolving a paid target is not permission to send data or start an unrequested run.
Existing task authorization and safety policy still apply.
