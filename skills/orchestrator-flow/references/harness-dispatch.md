# Harness Dispatch & Metrics Reference

This reference supports `orchestrator-flow` across T3 Code and standalone agent harnesses.

## 1. T3 Code (preferred multi-provider orchestrator)

1. Call `orchestrator_capabilities` once per thread to get exact live `providerInstanceId`,
   `model`, `options`, and `canRunChildTask` status.
2. Typical targets on this workstation (verify live availability before recommending):
   - **Orchestrator (baseline)**:
     - `providerInstanceId: "claudeAgent"`, `model: "claude-fable-5-2"`, `options: { effort: "high" }` (or `"medium"`)
     - Fallback when `claudeAgent` is not signed in: `antigravity` / `claude-opus-5-5` or `codex` / `gpt-6.3-astra`
   - **Executor (baseline — local Qwen 4 35B Uncensored, MLX)**:
     - Primary (always prefer when up — much faster): `providerInstanceId: "opencode"`, `model: "mlx-serve/qwen4-35b-a3b-uncensored"` (MLX-Serve on `127.0.0.1:8001`)
     - Fallback only if MLX-Serve is offline: `providerInstanceId: "opencode"`, `model: "ollama/qwen4:35b-a3b"` (Ollama on `127.0.0.1:11434`)
     - Quick liveness probe if unsure which local server is running:
       ```sh
       curl -sf --max-time 2 http://127.0.0.1:8001/v1/models >/dev/null && echo "mlx-serve: UP" || echo "mlx-serve: DOWN"
       curl -sf --max-time 2 http://127.0.0.1:11434/v1/models >/dev/null && echo "ollama: UP" || echo "ollama: DOWN"
       ```
   - **Reviewer (baseline)**:
     - `providerInstanceId: "antigravity"`, `model: "gemini-4-neon"`, `options: { thought_level: "high" }`
3. Delegate each role with `delegate_task`, recording every returned `childThreadId`.
4. Collect metrics at the end with:
   ```sh
   node ~/.agents/skills/orchestrator-flow/scripts/collect-metrics.mjs \
     --since "<workflowStartIso>" \
     --role "orchestrator:<threadId>" \
     --role "executor:<threadId>" \
     --role "reviewer:<threadId>" \
     --format markdown
   ```

## 2. Standalone harnesses (Claude Code, Codex, OpenCode, Pi, Gemini CLI)

When T3 MCP tools (`orchestrator_capabilities`, `delegate_task`) are not present in the
current session, dispatch stages using the user's confirmed local CLIs and measure
wall-clock time around each invocation:

- **OpenCode (local Qwen 4 35B Uncensored — primary)**:
  ```sh
  opencode run --model mlx-serve/qwen4-35b-a3b-uncensored --format json "<prompt>"
  # fallback only if MLX-Serve is offline:
  # opencode run --model ollama/qwen4:35b-a3b --format json "<prompt>"
  ```
  Capture the returned OpenCode `sessionID` (`ses_...`) and pass
  `--session executor:opencode:<sessionID>` to `collect-metrics.mjs`.
- **Claude Code**:
  ```sh
  claude -p --model claude-fable-5-2 --output-format json "<prompt>"
  ```
  Capture `session_id` (or `usage` + `duration_ms` directly from the JSON output) and pass
  `--session orchestrator:claude:<session_id>` or `--entry '<json>'`.
- **Codex CLI**:
  ```sh
  codex exec --model gpt-6.3-astra --json "<prompt>"
  ```
  Capture the session ID or token usage from the JSON stream and pass
  `--session <role>:codex:<sessionId>` or `--entry '<json>'`.
- **Pi**:
  Use `pi` (with `~/.config/agent-config/model-routing.json` / `agent-model-route` if
  appropriate) and pass `--session <role>:pi:<sessionFilePath>` to `collect-metrics.mjs`.

## 3. Manual metric entry fallback

When a harness reports tokens and duration directly in JSON output rather than a local
SQLite/JSONL store, pass `--entry` directly to `collect-metrics.mjs`:

```sh
node ~/.agents/skills/orchestrator-flow/scripts/collect-metrics.mjs \
  --entry '{"role":"orchestrator","provider":"claude","model":"claude-fable-5-2","durationMs":18400,"inputTokens":4200,"cacheReadTokens":12000,"outputTokens":950}' \
  --entry '{"role":"executor","provider":"opencode","model":"mlx-serve/qwen4-35b-a3b-uncensored","durationMs":41200,"inputTokens":6100,"outputTokens":1850}' \
  --entry '{"role":"reviewer","provider":"antigravity","model":"gemini-4-neon (thought_level=high)","durationMs":23700,"inputTokens":5400,"outputTokens":1120,"reasoningTokens":640}' \
  --format markdown
```

## 4. Supported native token stores

`collect-metrics.mjs` reads local stores read-only:

| Provider / Driver | Native Store |
| --- | --- |
| T3 Code timing & mapping | `~/.t3/userdata/statev2.sqlite` |
| OpenCode | `~/.local/share/opencode/opencode.db` (`message` table) |
| Antigravity | `~/.t3/userdata/providers/antigravity/*/antigravity-acp/conversations/<id>.db` and `~/.gemini/antigravity*/conversations/<id>.db` (`gen_metadata` table) |
| Claude Code | `~/.claude/projects/**/<sessionId>.jsonl` |
| Codex | `~/.codex/sessions/**/*<sessionId>.jsonl` |
| Pi | `~/.pi/agent/sessions/**/*<sessionId>*.jsonl` |
