# Plan: Pi-only routing with local models and OpenRouter

Date: 2026-09-02

Executed 2026-09-02 in conversation with the user; each step was verified by the
repo's test suites before moving on.

## Steps

1. Update `model-routing.json` to Infra.md's policy; iterate to Pi-only with
   vendor-split provider families and explicit review lanes.
2. Extend `scripts/model-routing.mjs`: hybrid bindings may go non-local only on
   the deep tier; the independent-review map accepts `{harness, provider, model}`
   lane objects; `resolveDispatchRoute` pins lane provider/model and re-checks
   family independence.
3. Add `bindReviewerRoute` in `pi/extensions/shared/model-routing.ts` and use it
   in `bindSpawnTask` so spawned reviewers get the lane model (gap found during
   implementation: reviewers previously inherited Pi's default model).
4. Restructure `pi/models.json`: drop legacy `spark` and `lmstudio`, add
   `moonshot`/`zai` vendor providers, catalog `z-ai/glm-5.3-flash`.
5. Remove Hermes: repo files, installer/uninstaller sections, tests, live
   `~/.hermes` coordinator state; rewrite affected skills coordinator-neutral.
6. Add SDLC playbook pieces: `sdlc/` convention, `agents/` subagents plus
   installer links, `REVIEW.md`, lessons-learned rule, `evals/` with runner.
7. Point work tracking at the develop vault (`Projects/{project}/planned|tasks|
   done`), update `Infra.md` (paths, providers, routing table) and `Index.md`.
8. Rewrite affected tests (`tests/model_routing_test.sh`, spawn/shared TS tests,
   install/uninstall assertions) and the routing-principle evals.

## Risks

- Renaming live Pi catalog providers could break `~/.pi/agent/settings.json` —
  mitigated by keeping the `openrouter` provider and its default model.
- Removing harnesses could break subagent spawn plumbing — mitigated with inert
  inherit stubs and the full extension test suite.

## Proof

`tests/*.sh` (10/10), `pi` npm test (all suites), `./evals/run.sh` (5 passed,
1 skipped pending a judge model), plus manual resolution checks of every
role/tier binding and all three review lanes.
