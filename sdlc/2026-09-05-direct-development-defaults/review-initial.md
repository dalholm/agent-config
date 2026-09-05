## Review: direct-development-defaults vs base 6206c0b

**Scope reviewed:** uncommitted working tree (21 modified tracked files + all untracked sources: `scripts/guidance.mjs`, ten imported skills, `docs/`, `evals/scenarios/`, `tests/guidance_test.py`, `tests/skill_catalog_test.mjs`, `deprecated/skills/complexity-router/`, sdlc artifacts) against spec `sdlc/2026-09-05-direct-development-defaults/spec.md` and REVIEW.md. I re-ran `tests/model_routing_test.sh` (pass) and `tests/guidance_test.py` (7/7 pass), confirmed the two tsc logs are byte-identical (baseline defect, not introduced), and exercised two additional migration edges in disposable `/tmp` homes. No real-home install, no git-state changes.

### Findings

**[MEDIUM] scripts/guidance.mjs:113 (with the carve-out at :130) — stale repo-owned `~/.agents/skills` links to `deprecated/skills` survive refresh when the skill name is still active**

The cleanup loop removes an owned link only when removing, when the name left the catalog, or unconditionally under `~/.pi/agent/skills`. Links under `~/.claude/skills` and `~/.codex/skills` are refreshed to the new tree by the link loop, but `~/.agents/skills` gets neither treatment ("externally managed; explicit Pi exclusions handle its duplicates"). Confirmed in a disposable home: `~/.agents/skills/tdd → <repo>/deprecated/skills/tdd` still points at the deprecated tree after `--refresh-guidance`, while the `.claude` equivalent is correctly re-pointed to `skills/tdd`. Observable impact: any harness that externally scans `~/.agents/skills` (the repo's own pre-change installer comments state OpenCode scans `~/.claude` and `~/.agents`) keeps serving the *deprecated* skill body, while Pi alone is shielded by the new per-name exclusion. This is conditional on such links existing — plausible, since the old Pi brace-exclusion group existed precisely because duplicates populated `~/.agents/skills` — and it undercuts the migration goal of retiring old skill bodies. Recommended fix: in the cleanup loop, also remove links whose resolved target falls inside `deprecated/skills` regardless of name (`ownedSkill` already guarantees the link is demonstrably repo-owned); refreshing in place is unnecessary since the directory is externally managed.

**[LOW] scripts/guidance.mjs:47 / install.sh:57 — valid commented `opencode.jsonc` now aborts refresh and full install**

`JSON.parse` on a `.jsonc` file with comments throws "expected plain JSON (comments are not supported)" before any write (verified in a fixture). Fail-closed and now documented in README, which is the safe direction, but it is a backward-compatibility change for *full* install: base skipped OpenCode edits with a manual hint and continued. A commented OpenCode config is valid for that harness, not malformed. Consider limiting the hard failure to `--refresh-guidance` (where skipping discovery silently would be worse) and warning-and-continuing in full-install mode.

**[LOW] scripts/guidance.mjs:158–165 — user-owned Pi exclusions named after deprecated skills can be silently dropped**

`managedSkills`/`duplicates` cover every name in `deprecated/skills`, so a user-added exclusion such as `!~/.agents/skills/orchestration/**` is filtered from `retained` and re-added only if a SKILL.md with an "Orca" header currently exists at that path. A foreign, non-Orca skill occupying one of those names (`orchestration`, `computer-use`, `linear-tickets`) would lose its exclusion and become Pi-visible after refresh. Narrow edge; keying the drop to entries the installer provably wrote (or re-detecting by existence alone, not Orca content) would close it.

**[LOW] pi/extensions/subagents/src/prompt.ts:5 — typo in model-facing tool description**

"…logical role, and tier; The caller owns selection…" — stray capital after the semicolon in the `subagent_spawn` description.

### Verified as sound

- Preflight-before-write, symlinked-settings refusal, dry-run purity, idempotent re-run, foreign-collision preservation, and dangling-link cleanup all behave as spec §6 requires (fixture-tested, including spaces in `$HOME`).
- Registry: new `openai`/`openai-codex`/`anthropic` entries carry family metadata only (no bindings/endpoints, per spec); reviewer lanes cross families; unknown provenance throws (test-passing). Native codex/claude routes resolve `inherit`.
- Orca retirement scope: remaining "orca" matches in active files are retirement notes; exclusion glob semantics validated against the real Pi package manager in `tests/skill_catalog_test.mjs`; app-managed Orca files are excluded, not deleted.
- Explicit-only skills carry `disable-model-invocation: true` + Codex `allow_implicit_invocation: false`; all intra-skill reference links resolve; archive is not discovered; retired complexity-router is body-preserved outside discovery with no active wrapper.
- Uninstall resolves the safe profile fail-closed before guidance removal; legacy-name links are included in cleanup.

**Limitations:** no live-home install performed; A1/A3/A4/A5 behavior scenarios lack fresh-context traces (acknowledged in verification.md); Codex/Claude runtime discovery of the new skills was validated structurally only; the MEDIUM finding's impact depends on actual `~/.agents/skills` state on the target machine.

**Pass with warnings** — one conditional MEDIUM (stale `.agents/skills` migration gap) to fix or explicitly defer before activation, plus three LOWs.
