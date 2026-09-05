# Governed development

Use this workflow when explicitly selected by the user or required by a project.
Task size alone does not activate it. Reuse existing decisions and approvals.

Keep one initiative directory, `sdlc/{YYYY-MM-DD}-{slug}/`, in the product repo:

1. intent.md: problem, desired outcome, constraints, and open decisions.
2. spec.md: requirements, design, and acceptance criteria.
3. plan.md: implementation slices, risks, and verification strategy.

Obtain approval before advancing each stage unless the user has explicitly waived
that stage or approved its concrete artifact already. Implement the approved scope
in an isolated Git worktree, with vertical TDD and meaningful non-code checks.

After implementation, give a fresh findings-only verifier the actual task and
acceptance criteria. Then obtain strict cross-provider review under REVIEW.md.
The author fixes findings and repeats affected checks. Report unfinished gates.
A separate plan is not needed when the user waived it; use the approved spec.

## Headless execution

Even outside the staged workflow, headless autonomy requires a finite approved plan,
an isolated branch/worktree, exact grants for gated operations, and the healthy
policy-defined execution profile (`agent-safety doctor`). Never run headlessly on
main. Stop at completion, an actual blocker, or a fundamental scope change.
Interactive work with the user present is not automatically headless autonomy.

Commit, push, merge, release, and deployment retain their applicable authority;
completing a workflow does not authorize an external write.
