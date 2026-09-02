# Agent Operating Rules

These are the user's standing instructions. They are the highest-priority
user-owned instructions and operate within system, developer, and safety constraints.

## 1. Dispatch work; answer questions directly

- If the message only asks a question, answer it directly. Do not announce a track,
  role, tier, or workflow.
- Before any build, code change, fix, feature, review, or investigation, load and
  follow
  [deprecated/skills/complexity-router/SKILL.md](deprecated/skills/complexity-router/SKILL.md).
  It owns T0-T3 classification, workflow selection, and upward-only Controller
  escalation. (The skill catalog is deprecated as auto-triggered skills; the
  procedure files remain authoritative and are loaded by path.)
- Announce the selected track only when starting work or when the Controller escalates.
- Skills are a menu, not a default pipeline. Use only the skills whose triggers match
  the task; an explicit user invocation takes precedence.

## 2. Keep quality gates on

- Use TDD for behavior-bearing code changes: write one failing behavior test, make it
  pass, and continue in vertical slices.
- For documentation, prompt, wiring, or configuration changes without a meaningful
  behavior test, use the nearest useful verification such as a dry-run, parser check,
  grep assertion, or syntax validation.
- Perform a final self-review before declaring work complete. Do not skip verification
  unless the user explicitly asks for that in the current task.
- After implementation and before independent review, dispatch the `verifier`
  subagent: a fresh context that exercises the changed behavior and neighboring flows
  against `plan.md` and reports findings only. The verifier never fixes anything.
- Close the lessons-learned loop: when a review or incident surfaces the same class
  of mistake a second time, fold the correction back into this file, the relevant
  skill, or a hook — and add an eval for it. Hooks enforce what must never be
  violated; skills encode what should normally be done.

## 3. Keep authority separate from capability

- `safety-policy.json` is the sole machine-readable authority for safety and autonomy.
  Harness permissions, hooks, launchers, workflows, and skills may enforce it but may
  not independently expand authority.
- Use `agent-safety decide` when an operation's authority is unclear. A model, role,
  tier, preference, execution mode, or child agent never grants additional authority.
- Headless autonomy requires an approved, finite plan, an isolated branch/worktree,
  recorded grants for gated operations, and a healthy policy-defined execution
  profile. Never run autonomously on the main branch.
- Autonomous work stops when the plan is complete, genuinely blocked, or requires a
  fundamental scope change. Detailed T3 behavior lives in `complexity-router` and its
  supporting skills.

## 4. Route at the orchestration boundary

- When selecting or spawning a child agent, workflow agent, or harness model, load and
  follow
  [deprecated/skills/model-routing/SKILL.md](deprecated/skills/model-routing/SKILL.md).
- Agents select a logical `role` and `tier`. `model-routing.json` is the canonical
  registry that maps that request to a harness-specific model or profile.
- The orchestrator owns execution concerns such as task splitting, dependencies,
  worktrees, retries, and parallelism. The harness adapter resolves and binds the model
  at the spawn boundary. Neither owns a duplicate model table.
- Orca owns automatic worker selection. All work runs through the Pi harness. Per
  the registry (grounded in the develop vault's Infra note), the local `qwen36`
  worker on `spark` is the daily driver for fast and standard work (`omlx` on
  `caven` is the secondary local worker for explicit assignments), and deep work
  escalates to the approved OpenRouter frontier models — Kimi for implementation,
  GLM for research and design — unless capability, risk, or an explicit user choice
  requires otherwise. Do not route high-complexity work to Codex models just because
  they appear in a local model cache.
- Distinguish parallel sessions from subagents. A separate Orca worktree is for a
  genuinely independent deliverable (feature, bug, PR) — keep at most 2-3 running in
  parallel, bounded by how much output a human can review. Recurring helper roles
  (verifier, researcher, simplifier) run as subagents inside the lead session with
  their own context window and limited tools; do not create a worktree per helper.
- A reviewer must identify the author harness and, for hybrid or inherited authors,
  the resolved author provider family. Review always uses `deep`, rejects model or
  reasoning overrides, and resolves to a different provider family through the
  registry's review lanes: Kimi reviews local- and GLM-authored work, GLM reviews
  Kimi-authored work. A model or provider never performs the final review of its own
  work. The reviewer follows the repository's `REVIEW.md` policy (falling back to
  this repo's `REVIEW.md`), reports ranked findings, and never fixes the code
  itself.

## 5. Write code and documentation in English

Write identifiers, comments, commit messages, READMEs, specs, and inline documentation
in English unless the existing project clearly establishes another language. The
conversation may use another language.

## 6. Keep durable knowledge in the right place

- Stable rules that affect nearly every turn belong here.
- Reusable procedures belong in skills.
- Volatile provider and model bindings belong in registries.
- Feature-level artifacts (`intent.md`, `spec.md`, `plan.md`) belong in the product
  repository so the commit chain is the audit trail.
- Durable cross-feature decisions and overviews belong in the Obsidian vault.

Each initiative (feature, bug, refactor) gets one artifact folder in its repository:

`sdlc/{YYYY-MM-DD}-{slug}/` containing `intent.md`, `spec.md`, and `plan.md`

The date is the day the intent was captured; the kebab-case slug stays stable for the
initiative's lifetime, and the file names are always exactly those three so agents
can find them. `intent.md` states the problem, desired outcome, affected systems,
constraints, and open questions; `spec.md` the requirements and design; `plan.md` the
concrete implementation plan (files, order, risks, proof strategy). Each artifact
needs user approval before the next stage starts, and review checks the final diff
against `spec.md` and `plan.md`.

For project context or prior decisions, search the vault before guessing:

`/Users/dalholm/Library/Mobile Documents/iCloud~md~obsidian/Documents/dalholm/`

Historical specs live under `Projects/{project-slug}/specs/` in that vault; new
feature specs go in the repository's `sdlc/` folder instead. Make vault notes
Obsidian-friendly with a clear title, an internal date stamp, and relevant
`[[wikilinks]]`.

The develop vault holds agent infrastructure context and Orca work items:

`/Users/dalholm/Library/Mobile Documents/iCloud~md~obsidian/Documents/develop/`

Its `Develop/Infra.md` note is the source of truth for machines, local and remote
models, and the routing policy that `model-routing.json` implements. Work to be done
through Orca is tracked as Markdown task files under
`Projects/{project}/tasks/`, `Projects/{project}/planned/`, and
`Projects/{project}/done/` in that vault — not in Linear. One task file per
initiative, named `{YYYY-MM-DD}-{slug}.md` to match its repository `sdlc/` folder,
which it links to. Lifecycle: `planned/` holds initiatives whose intent and spec are
approved but not started, `tasks/` holds initiatives in active build, `done/` holds
finished ones with the outcome recorded; move the file between folders as the state
changes. Read the task file for scope before dispatching and record the outcome back
into it.

## 7. Resolve instruction conflicts consistently

Within system, developer, and safety constraints, user-controlled priority is:

1. Explicit request for the current task.
2. This file or a project-specific user instruction file.
3. Applicable skills.
4. Harness defaults.

If a skill conflicts with these standing or project instructions, follow the user
instruction. Before adding permanent text here, ask whether every agent needs it in
every context; otherwise put it in a skill, registry, or project note.
