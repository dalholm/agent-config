# Intent: Pi-only routing with local models and OpenRouter

Date: 2026-09-02

## Problem

The agent configuration still assumed a multi-harness world: Hermes acted as a
development coordinator, the routing registry bound Codex and Claude models, the
independent-review chain dispatched to Claude/Codex harnesses, and work items lived
in Linear. The develop vault's Infra note (the source of truth for machines and
models) had drifted from the actual configuration, and the setup predated the
AI-native SDLC playbook's artifact chain, verifier role, review policy, and evals.

## Desired outcome

All agent work runs through the Pi harness with the local `qwen36` worker on
`spark` as the daily driver, `omlx` on `caven` as an explicitly selected secondary,
and the approved OpenRouter frontier models (Kimi 3 Max, GLM 5.3 Max) for deep
work. Independent review crosses model-vendor families (Kimi ↔ GLM) without any
Claude/Codex dependency. Hermes is fully removed. Work items are Markdown task
files in the develop vault instead of Linear, and each initiative carries an
`sdlc/{date}-{slug}/` artifact chain per the AI-native SDLC playbook.

## Affected systems

`model-routing.json`, `scripts/model-routing.mjs`, `pi/models.json`, the Pi
extensions (shared routing, subagents, workflows), install/uninstall scripts,
skills (`orca-development-orchestrator`, `spec-with-orca`, `model-routing`,
`ask-matt`, `grilling`), `AGENTS.md`, `README.md`, the test suites, the develop
vault (`Infra.md`, `Index.md`, `Projects/`), and the live `~/.hermes` state.

## Constraints

- Pi's live default model (`openrouter` / `z-ai/glm-5.3-flash`) must keep working.
- The subagent spawn plumbing for other backends stays intact; only routing policy
  removes them (inert inherit stubs remain for explicit user choice).
- A provider family never performs the final review of its own work.
- Hybrid bindings below the deep tier must stay local.

## Open questions

- Task-file lifecycle details beyond planned/tasks/done folder moves (deferred).
- CI wiring for `evals/run.sh` (repo has no pipeline yet).
