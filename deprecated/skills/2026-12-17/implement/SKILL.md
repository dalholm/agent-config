---
name: implement
description: "Explicitly implement a supplied task, specification, or tickets in the current session with focused changes and meaningful verification."
disable-model-invocation: true
---

# Implement agreed work

Read the supplied scope and acceptance criteria. Use the current session and
selected model; preserve unrelated work. Reuse the user's existing approvals.
A new plan is useful only if unresolved complexity needs it, and is not required
when the user has explicitly waived it.

Use [tdd](../tdd/SKILL.md) for behavior changes. Run focused checks while working
and the applicable broader checks before completion. Use appropriate validation
for documentation and configuration. Investigate failures before changing scope.

Self-review the final diff against the request. A separate verifier or reviewer is
optional unless the user/project requires one. Report what changed, verification,
and remaining gaps. Do not automatically commit, publish, switch providers, or
start another workflow; follow the task's actual authority.
