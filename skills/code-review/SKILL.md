---
name: code-review
description: "Review a branch, commit, PR, or working-tree changes against the request and project conventions. Use for a requested review or a selected workflow review step; report findings without editing."
---

# Review a change

Read the project's REVIEW.md, or the installed fallback at
`~/.config/agent-config/REVIEW.md`. Establish the requested scope and base. For a
branch use the merge base; for local work inspect staged, unstaged, and relevant
untracked files. Do not declare an empty committed diff clean while local changes
remain. Record the snapshot and any scope limitation.

Use the user request as the contract, plus a spec/plan if supplied. A missing
tracker configuration or formal spec does not block ordinary review. Look for
correctness, security, regressions, and tests that fail to exercise the promised
behavior. Separate pre-existing issues from introduced defects.

Report actionable findings with severity, file:line, impact, and a suggested fix.
Do not edit files or commit. A review can have no findings; report unverified
behavior separately. Do not create mandatory parallel reviewers for the two
perspectives of code quality and requirement compliance.

Use native review in the selected session/harness by default. If the user or
project requires strict cross-provider review, use the model-routing procedure
and its provenance constraints; never present self-review as independent evidence.
