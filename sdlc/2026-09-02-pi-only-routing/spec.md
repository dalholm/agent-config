# Spec: Pi-only routing with local models and OpenRouter

Date: 2026-09-02

## Requirements

1. **Registry matches Infra.md.** Providers are `qwen36` and `omlx` (family
   `local`), plus `moonshot` and `zai` — one provider per OpenRouter model vendor,
   each its own family, so review can cross families. No Codex/Claude/anthropic
   model bindings remain; those harnesses exist only as inert `inherit` stubs.
2. **Daily driver.** `scout/fast`, `coder/fast`, and `coder/standard` bind to
   `qwen36` / `qwen3.6-35b`. `omlx` has no automatic route and is selected
   explicitly.
3. **Frontier escalation.** `coder/deep` binds Kimi (`moonshotai/kimi-k3`);
   `researcher/deep` and `designer/deep` bind GLM (`z-ai/glm-5.3`). Hybrid
   bindings below deep must validate as local.
4. **Cross-family review lanes.** The independent-review map supports explicit
   `{harness, provider, model}` lanes: local → Kimi, moonshot → GLM, zai → Kimi.
   The resolver pins the lane's provider/model onto the reviewer route, and the
   spawned reviewer receives the lane model, never the harness default.
5. **Hermes removed.** Runtime files, installer/uninstaller sections, tests, and
   live `~/.hermes` coordinator state (SOUL block, repo-owned skill links) are
   gone; skills are rewritten coordinator-neutral.
6. **Vault tasks replace Linear.** Work items are `{YYYY-MM-DD}-{slug}.md` files
   under `Projects/{project}/planned|tasks|done` in the develop vault, matching
   the repository's `sdlc/{YYYY-MM-DD}-{slug}/` artifact folder.
7. **AI-native SDLC alignment.** `sdlc/` artifact chain convention in AGENTS.md;
   report-only `verifier`, `researcher`, `simplifier` subagents in `agents/`
   linked to `~/.claude/agents/`; `REVIEW.md` review policy (three passes,
   severity tiers, reviewer never fixes); lessons-learned rule; principle-based
   evals under `evals/` (deterministic + DeepEval G-Eval) with `evals/run.sh`.

## Acceptance criteria

- `resolveModelRoute`/`resolveDispatchRoute` produce the bindings above, and
  review lanes never resolve to the author's family.
- All shell test suites, all Pi extension suites, and `./evals/run.sh` pass.
- No Hermes references remain outside the `pi-hermes-memory` npm exclusion.
- Pi's live catalog keeps the `openrouter` provider and the `glm-5.3-flash`
  default.
