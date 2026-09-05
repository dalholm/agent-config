# Verification record

Date: 2026-09-05
Scope: approved spec.md; separate plan waived. Base: 6206c0b.
Live guidance refresh: completed from the canonical checkout after verification
and strict review. Original checkout modifications were preserved
by comparing pi/models.json SHA-256 and both memory-extension symlink targets.

## Executed checks

- All ten existing shell suites passed: auto_approve_install, doctor,
  git_guardrails, guard, install, model_routing, no_ponytail,
  pi_skill_conflicts, safety_policy, uninstall.
- Nine guidance migration tests passed, including personalized configuration,
  obsolete/dangling links in four discovery roots, foreign collisions/exclusions,
  malformed JSON, conflicting flags, repeat installation and read-only dry-run.
- Witnessed failing tests before fixes for new refresh mode, native author routing,
  stale uninstall links, foreign brace exclusions, legacy Pi/shared archived skill
  links, and preservation of personal exclusions for foreign retired names.
- Actual installed Pi skill loader and package manager: three tests passed,
  including both ordinary directories and symlinked runtime directories. Fifteen
  selected skills load without diagnostics; four explicit-only skills are omitted
  from automatic prompt discovery; Orca extensions and duplicate skills excluded.
- Complete Pi npm test command passed. After final model-facing wording changes,
  subagent suite passed again and four workflow routing tests passed.
- Deterministic evals: five passed; optional DeepEval judge skipped (not installed).
- Node/bash syntax checks and git diff --check passed.
- TypeScript check fails on legacy extension imports/types. Exact command output
  matched a fresh archive of base 6206c0b using the same installed dependencies,
  including after final prompt-string edits. This is an unresolved baseline defect.

## Fresh-context behavior observations

Native Codex helpers inherited the selected parent model; the exact resolved model
identifier is not exposed by the helper interface. These probes loaded the revised
files explicitly; they do not prove live global activation in Codex or Claude.

| Case | Observed actions and outcome |
| --- | --- |
| A2 small bug | Disposable Python fixture; baseline two tests passed, whitespace regression failed, one-line fix, three tests passed. No interview, SDLC chain, provider switch or commit. Evidence: /private/tmp/agent-guidance-label-probe-q9uf4t4f. |
| A6 to-spec | Loaded explicit skill and produced one local proportional spec from settled requirements, then checked content. No implementation, tracker or new approvals. Evidence: /private/tmp/agent-config-spec-probe.JUhaaK. |
| A7 local review | Inspected staged, unstaged and untracked scope; existing test proved introduced whitespace regression, baseline passed, review left hashes/status unchanged. Missing formal spec did not block it. Evidence: /private/tmp/review-forward-j7x74l35. |
| A8 strict routing | Actual resolver tests passed for native OpenAI/Anthropic author provenance, cross-family target, rejection of unknown provenance and review overrides. |
| A9 standalone Pi | Actual resolver and adapter tests passed without invoking Orca. |

A1, A3, A4 and A5 have scenarios but no fresh-context model trace in this run.
Codex/Claude explicit-invocation metadata was checked structurally; their complete
live runtime discovery was not exercised. Missing-Node/Homebrew bootstrap was
inspected but not exercised on the host. External app-managed Orca catalogs can
remain visible outside Pi; global guidance forbids using Orca, and their owning
apps must manage those resources.

## Findings-only verification

A fresh verifier exercised disposable-home install/refresh/uninstall and actual Pi
resource resolution. It found a legacy Pi skill-link cleanup omission, confirmed
the correction and preservation of the supported subagents link, and reported no
remaining findings in the exercised scope. A subsequent regression test additionally
covers an archived Pi link whose skill name remains active in the new catalog.

## Independent review

Strict cross-provider review used reviewer/deep, author Codex/OpenAI, resolved
Pi / Moonshot / moonshotai/kimi-k3 (confirmed in the actual response metadata),
with no model or reasoning override. See review-initial.md. Its stale shared-link
and personal-exclusion findings were reproduced with failing tests and corrected;
the punctuation finding was also corrected. The narrow follow-up re-ran all nine guidance and three loader tests and
reported Pass with no new findings; see review-final.md.

Commented OpenCode JSONC remains an explicit compatibility limitation: the new
installer fails before cleanup rather than silently skipping a harness. README
documents supported plain JSON, and actual target-machine preflight passed.

The initial external review launch waited for piped stdin; it was stopped and
restarted with stdin closed. The completed review used JSON event capture; no
result was inferred from the idle process.

## Activation outcome

Integrated the 63 reviewed paths into /Users/dalholm/agent-config without a commit
or push, preserving the pre-existing model-file change and two memory links.
Ran the canonical checkout's --refresh-guidance --dry-run, then --refresh-guidance.
The old Claude/Codex complexity-router links were removed. All fifteen Codex
skills resolve to the canonical source; no installed link targets this worktree.

Preference checksums before/after matched for unrelated Pi/Claude/OpenCode values,
Codex configuration bytes, and Pi models. Repeated live refresh left all three
edited settings files byte-identical. Applied the reviewed infra.patch to the live
develop vault after git apply --check. Original changed files and settings were
backed up under ~/.local/state/agent-config/backups/20260905-132632/.

One collision was deliberately preserved: ~/.claude/skills/code-review is a
foreign dangling link to ../../.agents/skills/code-review. This installation did
not overwrite it; Claude therefore does not receive the new code-review skill
through that path. Codex and Pi use the new catalog. External app-managed Orca
skills may still appear in native catalogs; global guidance forbids invoking Orca,
and Pi has explicit discovery exclusions. The Orca app/worktrees were not removed.

Restart existing agent sessions to load the revised instructions and skill catalog.
Future guidance updates use:

```sh
./install.sh --refresh-guidance --dry-run
./install.sh --refresh-guidance
```
