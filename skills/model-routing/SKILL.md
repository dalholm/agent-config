---
name: model-routing
description: Resolve logical roles and tiers for explicitly selected standalone Pi dispatch or strict cross-provider review. Native sessions and native helpers retain their selected model without this workflow.
---

# Model routing

The caller owns scope, decomposition, retries, and concurrency. The canonical
`model-routing.json` maps logical role/tier to a harness binding at dispatch.
Use `agent-model-route --list` to inspect it; if unavailable, read the repository
registry. Do not duplicate model tables or infer bindings from model caches.

Choose the role for the concrete step: generalist, scout, researcher, coder,
designer, reviewer, or orchestrator. Choose fast for routine low-risk work,
standard for ordinary implementation/investigation, and deep for difficult or
high-risk work. Independent strict reviewer routes require deep.

```sh
agent-model-route --harness pi --role coder --tier standard
agent-model-route --harness codex --role coder --tier standard
agent-model-route --role reviewer --tier deep \
  --review-of-harness codex --review-of-provider-family openai
```

`inherit` preserves the active model; it is not permission to select a paid one.
`hybrid` uses registered bindings where present and otherwise inherits.
`explicit` binds a model; `preset` binds an existing isolated profile. Native
Codex/Claude work does not have to pass through Pi. Standalone Pi automaticRoutes
only apply when a caller actually requests routed execution.

For non-review work, explicit user model choices take precedence within capability
and safety constraints. At a routed spawn boundary, pass role/tier and apply the
resolved binding. Native helper interfaces can inherit without external routing.

Strict review requires actual author harness and provider family (including native
`openai` or `anthropic` provenance), a different reviewer family, and no model or
reasoning override. Use the registry's reviewer lane, not a differently named role
to bypass its checks. Unknown provenance or unavailable reviewers must be reported.
Pi in-process workflows do not satisfy this strict review boundary.

Record requested role/tier and resolved target for routed runs. No routing choice
expands authority, approves spending, or authorizes unrequested external actions.
