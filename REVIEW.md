# Review policy

Review the requested scope and return actionable findings ranked by severity.
Never edit source, tests, or configuration while reviewing. A clean review is a
valid result; do not invent findings or praise to fill a template.

## Scope and evidence

Use the user's requested base and include relevant uncommitted/untracked work when
that is the subject of the review. A committed branch comparison alone does not
cover working-tree changes. Name the snapshot, base, and limitations reviewed.

Check correctness, security, race conditions, error handling, regressions,
performance, and whether tests exercise the promised behavior. Compare against the
user request and project conventions, plus spec/plan when present. Missing formal
artifacts are not a defect for ordinary direct work. Do not flag unrelated baseline
issues as introduced by the change.

## Review depth

Self-review is the default completion check. A fresh review or verifier can add
confidence when requested, required by the project, or justified by risk. Label
self-review versus separate review accurately. Native separate review can use the
selected harness; no different provider is required for ordinary review.

When strict cross-provider review is explicitly required, use the registry's
`reviewer/deep` lane with author harness and resolved provider family. It rejects
same-family review and model/reasoning overrides. If unavailable, report the gap;
do not call self-review or a differently named same-family helper independent proof.
See the installed `docs/workflows/model-routing.md` for dispatch details.

## Findings

For each finding, provide severity, file:line, the problem, its observable impact,
and a recommended fix described in prose. Only the author applies fixes.

- HIGH: correctness, security, or data-loss issue that blocks acceptance.
- MEDIUM: material issue to fix or explicitly defer.
- LOW: actionable minor issue; omit speculative style preferences.

End with `Pass`, `Pass with warnings`, or `Fail`, plus any unverified behavior.
A HIGH finding means Fail. Retest/re-review the affected scope after fixes rather
than repeating every unrelated check.

If the same failure recurs, propose a focused correction to the applicable skill,
project rule, or deterministic check. Add global rules only when they apply broadly.
