## Follow-up review: fix verification

**Scope:** the four prior findings only. Read `scripts/guidance.mjs`, `install.sh`, `prompt.ts`, README, and the new regressions; re-ran `tests/guidance_test.py` (9/9 pass) and `tests/skill_catalog_test.mjs` (3/3 pass).

### Findings resolution

**[MEDIUM] stale `~/.agents/skills` deprecated links — RESOLVED.**
The cleanup loop (`scripts/guidance.mjs:113`) now adds `|| inside(target(path), join(repo, "deprecated/skills"))` to the removal condition, applying to all four destinations. Since `ownedSkill` already proves the link points into the repo's `skills/` or `deprecated/skills/`, this exactly implements the recommended fix: remove, don't refresh, in externally managed directories. Regression `test_remove_archived_shared_skill_link_even_when_name_remains_active` covers the active-name case.

**[LOW] foreign retired-name exclusions dropped — RESOLVED.**
`managedSkills` is now built from `duplicates` (current catalog names only) plus `skillExclusions`, which is gated on the actual Orca-header check for the shared retired names (`orchestration`, `computer-use`, `linear-tickets`). A personal exclusion for a non-Orca foreign skill at a retired name is no longer filtered from `retained`. Covered by `test_preserve_personal_exclusion_for_foreign_retired_name`. The explanatory comment matches the behavior.

**[LOW] prompt.ts punctuation — RESOLVED.**
`pi/extensions/subagents/src/prompt.ts:5` now reads "…logical role, and tier. The caller owns selection…".

**[LOW] JSONC compatibility — EVALUATED, accepted as documented limitation.**
The fail-closed behavior is unchanged: `JSON.parse` failure throws in `preflight` before any write (including before dangling-link cleanup), so a commented `opencode.jsonc` is preserved intact with a clear error rather than stripped of comments or partially updated. README lines 35–38 now state plainly that supported edited settings are plain JSON. Given the constraint against writing back through a lossy round-trip and the out-of-scope nature of a comment-preserving JSONC writer, aborting is the defensible failure direction — the user's config is never degraded, and the fix path (strip comments manually) is a one-time action. The residual cost is that full install no longer warn-and-continues for this harness, but that is a documented trade-off, not a defect. No objection.

### New issues in this delta

None. The delta is narrow and each fix carries a targeted regression.

**Pass**
