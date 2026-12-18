---
name: orchestrator-flow
description: "Run a three-model Orchestrator -> Executor -> Reviewer workflow with interactive per-stage model selection, live recommendations, independent verification, and a final token + time report per model. Use when the user asks to orchestrate a task across models (e.g., 'orkestrera detta', 'orkestrera ...', 'orchestrate this', 'orchestrator flow', or '$orchestrator-flow'). Do not trigger on ordinary single-model coding or question requests."
---

# Orchestrator Flow (Orchestrator -> Executor -> Reviewer)

Run a structured three-stage multi-model delivery loop where separate models handle
**orchestration**, **execution**, and **independent review**, ending with a verified
per-model **token and wall-clock time report**.

Reply to the user in the language they wrote in (e.g., Swedish if they wrote in Swedish).

## Preferred baseline triad

Start your recommendation from this preferred baseline, adjusted for live availability
and task fit:

| Stage | Preferred baseline model | Typical T3 target |
| --- | --- | --- |
| **Orchestrator** | Claude Fable 5.2 | `claudeAgent` / `claude-fable-5-2` |
| **Executor** | Local Qwen 4 35B Uncensored (MLX) | `opencode` / `mlx-serve/qwen4-35b-a3b-uncensored` (much faster; fallback to `ollama/qwen4:35b-a3b` only if MLX-Serve is offline) |
| **Reviewer** | Gemini 4 Neon (High) | `antigravity` / `gemini-4-neon` (`thought_level: "high"`) |

## Step 1: Discover live models and ask for confirmation (mandatory every run)

Before doing any planning or implementation work, ALWAYS ask the user which models to
use in each stage, accompanied by your best recommendation for this specific task.

1. **Check live availability**:
   - **In T3 Code**: call `orchestrator_capabilities` (once per thread) to inspect enabled
     providers, `canRunChildTask`, auth constraints, exact model IDs, and options.
     When `opencode` is enabled and local models are omitted from the short list, check
     `~/.config/opencode/opencode.jsonc` and verify that MLX-Serve (`127.0.0.1:8001`) is
     serving `mlx-serve/qwen4-35b-a3b-uncensored` first (always prefer it over Ollama
     `qwen4:35b-a3b` when up, since MLX Uncensored is significantly faster).
   - **Outside T3 Code** (Claude Code, Codex, OpenCode, Pi, Gemini CLI): read
     [harness-dispatch.md](./references/harness-dispatch.md) and verify which CLIs/local
     model endpoints are actually available.
2. **Formulate your best recommendation**:
   - Prefer the baseline triad above whenever each provider is authenticated and healthy.
   - If a baseline provider is currently unavailable (e.g., not signed in, disabled, or
     local server offline), state that briefly and recommend the strongest currently
     runnable alternative for that stage (and keep the baseline noted so the user knows
     why a fallback was recommended).
   - Recommend appropriate reasoning/effort settings for the task's complexity (e.g.
     `high` for the Reviewer, `medium`/`high` for the Orchestrator) with a 1-line reason
     per stage.
3. **Ask the user concisely**:
   - Present the three roles, your recommended model + reasoning level for each, and
     available alternatives.
   - Explicitly let the user accept with a short reply such as **"kör på din rekommendation"**
     / **"kör"** (or pick the `(Recommended)` option if using an interactive question UI),
     or override any stage with another model.
   - Wait for the user's confirmation before starting Step 2. Never switch away from a
     user-confirmed model silently — if a chosen model fails or is unavailable, stop and
     report the error.

## Step 2: Record start timestamp and orchestrate

Record the workflow start timestamp in ISO-8601 UTC (`workflowStartIso`) before running
Stage 1 so metrics exclude unrelated earlier turns on the same thread.

- **Stage 1 — Orchestrator**:
  - Break the user's request into a numbered checklist of concrete deliverables, target
    files/scope, constraints, and objective verification criteria (tests, commands, or
    checks that prove each item is fulfilled). Keep it proportional to the task.
  - If the current session already runs on the user's chosen Orchestrator model, perform
    orchestration directly in this thread (track the current `threadId` with `--since`).
  - If the user selected a different model as Orchestrator, delegate Stage 1 to that
    model via `delegate_task` (`role: "design"`, `mode: "wait"` or `"async"`) and instruct
    it to return the numbered checklist, file scope, and verification commands without
    editing files yet. Record its `childThreadId`.

## Step 3: Execute with the Executor model

- Delegate execution of the Orchestrator's numbered checklist to the chosen **Executor**
  model (`delegate_task` with `role: "implementation"` in T3 Code, or CLI dispatch from
  [harness-dispatch.md](./references/harness-dispatch.md) outside T3).
- Pass the full self-contained brief in `task`:
  - Original goal and constraints
  - The Orchestrator's exact numbered checklist
  - Concrete verification commands to run and report
  - Explicit rule: make minimal, focused changes and do not claim checks passed unless run
- Record every Executor `childThreadId` (or session ID + start/end duration).
- Follow T3 delegation rules: do not poll running delegates (`task_status`, `sleep`);
  let the completion wakeup resume you.

## Step 4: Independently review and verify with the Reviewer model

- Delegate review to a **fresh** child using the chosen **Reviewer** model (`delegate_task`
  with `role: "review"` in T3 Code).
- Pass the original user request, the Orchestrator's numbered checklist, and the
  Executor's summary (plus relevant git diff/file scope).
- Instruct the Reviewer to:
  1. Inspect the actual modified files, `git diff`, and verification/test results without
     editing files.
  2. Check **every numbered item** on the Orchestrator's checklist individually (`MET` / `GAP`).
  3. Return a clear `PASS` or `FAIL` verdict with concrete `file:line` findings and missing
     verifications.
- Record the Reviewer `childThreadId`.
- **If `FAIL`**:
  - Route actionable gaps back through the Orchestrator (or directly to a focused
    Executor pass when findings are unambiguous) to fix only the identified issues.
  - Re-verify with a **new** Reviewer `delegate_task` (never reuse a finished review
    thread with `t3_thread_send`).
  - Record each additional Executor/Reviewer `childThreadId` so every pass is included in
    the final token and time totals.
  - Cap automatic fix-review loops at **2 iterations**; if still failing, stop and report
    the remaining blockers to the user.

## Step 5: Collect exact metrics and deliver the final report

Run the bundled metrics collector script (`./scripts/collect-metrics.mjs`, installed at
`~/.local/bin/orchestrator-metrics` and `~/.agents/skills/orchestrator-flow/scripts/collect-metrics.mjs`)
to extract verified per-model tokens and wall-clock durations from local T3 and provider
session stores:

```sh
node ~/.agents/skills/orchestrator-flow/scripts/collect-metrics.mjs \
  --since "<workflowStartIso>" \
  --role "orchestrator:<orchestratorThreadId>" \
  --role "executor:<executorThreadId>" \
  --role "reviewer:<reviewerThreadId>" \
  --format markdown
```

Pass `--role` multiple times if a stage ran more than one pass (e.g., two Executor or
Reviewer threads). Outside T3 Code, pass `--session <role>:<provider>:<nativeId>` or
`--entry '<json>'` (see [harness-dispatch.md](./references/harness-dispatch.md)).
Wait until child tasks have completed before running the collector so final token logs
are flushed. Never invent or estimate token counts: if a provider does not expose local
token logs, keep `unavailable` in the table and note why.

### Final report structure

1. **Checklist fulfillment**: Each numbered point from the Orchestrator with status
   (`Done` / `Verified` / `Remaining`) and key changed files.
2. **Reviewer verdict & evidence**: Final `PASS`/`FAIL` verdict, tests/checks run, and
   any remaining caveats.
3. **Model usage report (Tokens & Time)**: Paste the exact Markdown table produced by
   `collect-metrics.mjs` showing Role, Model, Passes, Input, Cache Read, Output,
   Reasoning, Total Tokens, Duration, and Grand Total.
