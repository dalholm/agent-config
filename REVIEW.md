# Review Policy

This is the review policy agentic reviewers follow for changes in this repository,
and the fallback policy for repositories without their own `REVIEW.md`. Give the
reviewer this instruction: "Review this change according to REVIEW.md. Do not modify
files. Return actionable findings ranked by severity."

## Ground rules

- The reviewer reads and reports; it never edits files, fixes findings, or commits.
- The reviewer is independent: a different provider family than the author
  (`AGENTS.md` §4), running at `reviewer/deep`, with no model or reasoning overrides.
- Findings go back to the authoring agent, which evaluates and fixes; the reviewer
  then re-reviews the fix.
- Do not praise the implementation. Only report actionable findings. An empty
  finding list is a valid result.

## Three passes

Run all three passes over the complete diff against the base branch.

### Pass 1 — Bugs

Correctness bugs, race conditions, missing error handling, broken edge cases,
backwards-compatibility breaks, performance regressions, and missing or misleading
tests.

### Pass 2 — Security

Injection risks, secrets or credentials in the diff, missing authentication or
authorization on new surfaces, unsafe handling of untrusted input, data leaking into
logs or external calls, and dependency risks introduced by the change.

### Pass 3 — Compliance

Does the diff match its `sdlc/{date}-{slug}/spec.md` and `plan.md`? Does it follow
the repository's documented conventions (`AGENTS.md`, `CLAUDE.md`, applicable
skills)? Flag unrequested scope, silent design departures from the plan, and
violations of the repo's architecture rules.

## Findings format

Report each finding as:

```text
[SEVERITY] file:line — one-line claim
Why it is a problem.
Recommended fix (described, not implemented).
```

Severity tiers:

- **HIGH** — must be fixed before merge: correctness, security, or data-loss risk.
- **MEDIUM** — should be fixed before merge unless the user explicitly defers it.
- **LOW** — improvement or consistency issue; fix or record as a follow-up task.

Order findings HIGH first. End with a one-line verdict: `Pass`, `Pass with
warnings`, or `Fail`, where any HIGH finding means `Fail`.

## Feedback into configuration

When a review surfaces the same class of mistake a second time, the fix is not just
the code: fold the correction into `AGENTS.md`, the relevant skill, or a hook, and
add an eval that would have caught it (`AGENTS.md` §2). Tune this policy when a pass
repeatedly produces noise or misses a class of defects.
