# agent-config

Shared personal defaults and a small, editable skill catalog for coding agents.
Ordinary work stays in the selected session/model. Plan when it helps, verify the
result, and use specialized procedures only for the task they actually serve.

## Working modes

- **Direct work:** questions, edits, debugging, and plans in the current session.
  No per-prompt router, required artifact chain, or automatic provider switch.
- Use `grilling` for a decision interview. Request `grill-with-docs` to also record
  decisions or `to-spec` to capture an agreement. Request implementation directly.
- **Standalone Pi:** optional routed tasks use model-routing.json at dispatch.
  Native Codex/Claude sessions and helpers can retain their selected model.
- **Governed work:** docs/workflows/governed-development.md provides staged
  approvals and strict review when explicitly selected or required by a project.

Orca is retired from active workflows. Existing worktrees, app-managed files, and
historical notes are preserved; this setup does not launch or require the app.

## Install or refresh

```sh
./install.sh --refresh-guidance --dry-run
./install.sh --refresh-guidance
```

Guidance refresh updates global instructions, conditional documentation links,
repo-owned skills/helper definitions, and routing discovery. It removes obsolete
repo-owned skill links (including dangling ones) and the old per-prompt router
hook. It updates Pi/OpenCode skill discovery and narrowly excludes legacy Orca
resources from Pi. Personal permissions, models, packages, themes, extension
files, and installed runtimes are preserved. It does not bootstrap tools.

The supported edited settings are plain JSON. Malformed JSON, JSONC comments, or
unsupported edited shapes fail before cleanup. Foreign skill links/directories
are preserved with a collision report. Guidance refresh requires Node; full
installation also uses jq for policy-managed settings.

Full setup on a new machine retains the existing permission-profile behavior:

```sh
./install.sh --dry-run --no-bootstrap
./install.sh                  # bootstrap missing tools and apply safe profile
./install.sh --no-bootstrap   # full configuration, including permissions
./install.sh --auto-approve   # explicit elevated profile; safety doctor required
```

`--refresh-guidance` cannot be combined with a permission-profile flag. Full
installation changes permission defaults, selects the repo Pi theme, removes
listed retired Pi packages, and links Pi runtime resources. Use guidance refresh
when updating instructions on an already personalized machine.

## What is shared

| Harness | Instructions | Skills |
| --- | --- | --- |
| Codex | ~/.codex/AGENTS.md | ~/.codex/skills links |
| Claude Code | ~/.claude/CLAUDE.md | ~/.claude/skills links |
| Pi | ~/.pi/agent/AGENTS.md | shared path in Pi settings |
| OpenCode | ~/.config/opencode/AGENTS.md | explicit skills.paths registration |
| Gemini CLI | ~/.gemini/GEMINI.md | ~/.agents/skills links |
| Antigravity / T3 Code | Client-specific | ~/.gemini/config/skills links |
| Other clients that read ~/.agents/skills | Client-specific | Same shared links |

The installer links each shared skill to the same source file in this checkout.
It preserves existing third-party directories and links on name collisions.
Clients may also provide their own project, built-in or plugin skills. The
instruction files link to AGENTS.md. Conditional references are reachable
through ~/.config/agent-config/docs, and the review fallback through
~/.config/agent-config/REVIEW.md. Restart your agent after changing its guidance.
Native skill catalogs owned by plugins/apps are outside this repository's control;
if an external Orca plugin remains visible, disable it in the owning application.

## Active skills

Nine shared skills support matching tasks. Use `tdd`, `diagnosing-bugs` and
`web-debug` for implementation and verification, `code-review` for review,
`codebase-design` and `domain-modeling` for design, `grilling` for interviews,
and `orchestrator-flow` for multi-model Orchestrator -> Executor -> Reviewer runs
(also installing `~/.local/bin/orchestrator-metrics` for per-model token and time
reports).

Use [`t3-project`](skills/t3-project/SKILL.md) to prepare a new or existing
project for the current T3 chat. It can copy selected files, initialize local
Git for new code projects and record confirmed decisions. T3's thread menu
completes the move once the conversation is idle.

The two explicit workflows, `grill-with-docs` and `to-spec`, retain
`disable-model-invocation` for Claude/Pi and `allow_implicit_invocation: false`
for Codex. Other clients may interpret invocation metadata differently.

Pi loads `analyze-sessions` and `model-routing` from its own runtime.
[Routing for strict reviews](docs/workflows/model-routing.md) remains available
from any agent. The [December archive](deprecated/skills/2026-12-17/) preserves
`grill-me`, `implement`, `pdf-reader` and `youtube-transcript` outside discovery.
To restore a skill, move its directory back to `skills/`, check its dependencies
and run `./install.sh --refresh-guidance`.

See [skill provenance](docs/skill-provenance.md) for the pinned upstream revision,
license, and deliberate local adaptations. Updates are reviewed imports, not an
automatically updating upstream plugin.

## Verification and review

Use vertical TDD for behavior changes, parser/dry-run checks for configuration,
and relevant tests plus final diff inspection. A separate helper is useful when
it adds confidence, not a required sequence for every change. REVIEW.md accepts
the actual request as its contract; ordinary work does not need formal artifacts.

Strict cross-provider review is a selected mode: reviewer/deep with actual author
provenance, no model/reasoning override, and an approved different-family target.
See [routing](docs/workflows/model-routing.md). Resolving a route does not authorize
a paid run or sending unrequested data to another provider.

```sh
python3 -m unittest discover -s tests -p guidance_test.py
node --test tests/skill_catalog_test.mjs
node --test skills/t3-project/tests/project.test.mjs
node --test tests/orchestrator_metrics_test.mjs
bash tests/install_test.sh
bash tests/uninstall_test.sh
bash tests/model_routing_test.sh
./evals/run.sh
npm --prefix pi test
npm --prefix pi run check
```

The Pi checks use dependencies installed under pi/node_modules. Behavioral skill
scenarios live under evals/scenarios; capture real agent outputs/tool traces to
evaluate them. Static metadata checks do not prove model behavior, and example
review text is not an actual agent evaluation.

## Safety and removal

safety-policy.json owns operation decisions and execution profiles. Permissions,
sandboxing, hooks, and routing never grant extra task authority. The catastrophic
shell guard covers its tested command patterns, not every equivalent API action.

```sh
agent-safety decide --operation read --mode interactive --authorized false
agent-safety doctor
./uninstall.sh --dry-run
./uninstall.sh --keep-permissions
```

Default uninstall resets supported permission settings to the safe profile;
--keep-permissions leaves them untouched. Removal cleans this checkout's links and
discovery entries, including links to skills retired since installation. It keeps
foreign files, backups, runtime auth, sessions, existing worktrees, and the repo.

Project/vault context lives in [docs/project-context.md](docs/project-context.md).
Pi-specific tools and extensions are documented in [pi/README.md](pi/README.md).
