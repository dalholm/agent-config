import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { DatabaseSync } from "node:sqlite";

const repo = fileURLToPath(new URL("..", import.meta.url));
const script = join(repo, "skills/orchestrator-flow/scripts/collect-metrics.mjs");

// Minimal protobuf encoder for building realistic Antigravity gen_metadata fixtures.
function encodeVarint(num) {
  let n = BigInt(num);
  const bytes = [];
  while (n > 0x7fn) {
    bytes.push(Number((n & 0x7fn) | 0x80n));
    n >>= 7n;
  }
  bytes.push(Number(n));
  return Buffer.from(bytes);
}

function pbVarint(field, val) {
  return Buffer.concat([encodeVarint((field << 3) | 0), encodeVarint(val)]);
}

function pbBytes(field, buf) {
  const payload = typeof buf === "string" ? Buffer.from(buf, "utf8") : buf;
  return Buffer.concat([encodeVarint((field << 3) | 2), encodeVarint(payload.length), payload]);
}

function makeAntigravityBlob({ input, output, cacheRead = 0, reasoning = 0, responseId }) {
  const usage = Buffer.concat([
    pbVarint(2, input),
    pbVarint(3, output),
    ...(cacheRead ? [pbVarint(5, cacheRead)] : []),
    pbBytes(7, responseId),
    ...(reasoning ? [pbVarint(9, reasoning)] : []),
  ]);
  const resp = pbBytes(4, usage);
  return pbBytes(1, resp);
}

function createFixtureRoot() {
  const root = mkdtempSync(join(tmpdir(), "triad-metrics-"));
  const t3DbPath = join(root, "statev2.sqlite");
  const ocDbPath = join(root, "opencode.db");
  const agDir = join(root, "antigravity-conversations");
  const claudeDir = join(root, "claude-projects");
  const codexDir = join(root, "codex-sessions");
  mkdirSync(agDir, { recursive: true });
  mkdirSync(join(claudeDir, "-Users-test-proj"), { recursive: true });
  mkdirSync(join(codexDir, "2026/12/18"), { recursive: true });

  const t3 = new DatabaseSync(t3DbPath);
  t3.exec(`
    CREATE TABLE orchestration_v2_projection_runs (
      run_id TEXT PRIMARY KEY,
      thread_id TEXT NOT NULL,
      ordinal INTEGER NOT NULL,
      provider TEXT NOT NULL,
      provider_thread_id TEXT,
      status TEXT NOT NULL,
      requested_at TEXT NOT NULL,
      completed_at TEXT,
      payload_json TEXT NOT NULL,
      provider_instance_id TEXT
    );
    CREATE TABLE orchestration_v2_projection_provider_threads (
      provider_thread_id TEXT PRIMARY KEY,
      thread_id TEXT,
      owner_node_id TEXT,
      provider TEXT NOT NULL,
      provider_session_id TEXT,
      status TEXT NOT NULL,
      first_run_ordinal INTEGER,
      last_run_ordinal INTEGER,
      updated_at TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      driver TEXT,
      provider_instance_id TEXT
    );
    CREATE TABLE orchestration_v2_projection_subagents (
      subagent_id TEXT PRIMARY KEY,
      thread_id TEXT,
      payload_json TEXT NOT NULL
    );
  `);

  const oc = new DatabaseSync(ocDbPath);
  oc.exec(`
    CREATE TABLE message (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      time_created INTEGER NOT NULL,
      time_updated INTEGER NOT NULL,
      data TEXT NOT NULL
    );
  `);

  return { root, t3DbPath, ocDbPath, agDir, claudeDir, codexDir, t3, oc };
}

function runCollector(args) {
  return execFileSync(process.execPath, [script, ...args], { encoding: "utf8" });
}

test("collects exact tokens and durations across Claude, OpenCode, Antigravity, and Codex T3 threads", () => {
  const fx = createFixtureRoot();
  try {
    // 1. Orchestrator: Claude Fable 5.2 (with earlier run filtered out by --since, plus streamed duplicate message.id)
    fx.t3.prepare(`INSERT INTO orchestration_v2_projection_runs VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
      "run:orch:1", "t-orch", 1, "claudeAgent", "pt-orch", "completed",
      "2026-12-18T09:00:00.000Z", "2026-12-18T09:01:00.000Z",
      JSON.stringify({
        id: "run:orch:1", threadId: "t-orch", ordinal: 1, providerInstanceId: "claudeAgent",
        modelSelection: { instanceId: "claudeAgent", model: "claude-fable-5-2", options: [{ id: "effort", value: "high" }] },
        startedAt: "2026-12-18T09:00:01.000Z", completedAt: "2026-12-18T09:01:00.000Z",
      }), "claudeAgent",
    );
    fx.t3.prepare(`INSERT INTO orchestration_v2_projection_runs VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
      "run:orch:2", "t-orch", 2, "claudeAgent", "pt-orch", "completed",
      "2026-12-18T10:00:00.000Z", "2026-12-18T10:00:15.500Z",
      JSON.stringify({
        id: "run:orch:2", threadId: "t-orch", ordinal: 2, providerInstanceId: "claudeAgent",
        modelSelection: { instanceId: "claudeAgent", model: "claude-fable-5-2", options: [{ id: "effort", value: "high" }] },
        startedAt: "2026-12-18T10:00:00.500Z", completedAt: "2026-12-18T10:00:15.500Z",
      }), "claudeAgent",
    );
    fx.t3.prepare(`INSERT INTO orchestration_v2_projection_provider_threads VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
      "pt-orch", "t-orch", null, "claudeAgent", "ps-orch", "active", 1, 2, "2026-12-18T10:00:15.500Z",
      JSON.stringify({ nativeThreadRef: { driver: "claudeAgent", nativeId: "claude-sess-1" } }),
      "claudeAgent", "claudeAgent",
    );
    writeFileSync(join(fx.claudeDir, "-Users-test-proj", "claude-sess-1.jsonl"), [
      JSON.stringify({
        timestamp: "2026-12-18T09:00:30.000Z",
        message: { id: "msg_old", role: "assistant", model: "claude-fable-5-2", usage: { input_tokens: 9999, output_tokens: 999 } },
      }),
      JSON.stringify({
        timestamp: "2026-12-18T10:00:05.000Z",
        message: { id: "msg_1", role: "assistant", model: "claude-fable-5-2", usage: { input_tokens: 1200, cache_read_input_tokens: 4000, cache_creation_input_tokens: 300, output_tokens: 100 } },
      }),
      // Later streaming snapshot for the same message.id must replace, not double-count
      JSON.stringify({
        timestamp: "2026-12-18T10:00:15.000Z",
        message: { id: "msg_1", role: "assistant", model: "claude-fable-5-2", usage: { input_tokens: 1200, cache_read_input_tokens: 4000, cache_creation_input_tokens: 300, output_tokens: 450 } },
      }),
    ].join("\n") + "\n");

    // 2. Executor: OpenCode local Qwen 4 35B
    fx.t3.prepare(`INSERT INTO orchestration_v2_projection_runs VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
      "run:exec:1", "t-exec", 1, "opencode", "pt-exec", "completed",
      "2026-12-18T10:00:16.000Z", "2026-12-18T10:01:02.000Z",
      JSON.stringify({
        id: "run:exec:1", threadId: "t-exec", ordinal: 1, providerInstanceId: "opencode",
        modelSelection: { instanceId: "opencode", model: "mlx-serve/qwen4-35b-a3b-uncensored" },
        startedAt: "2026-12-18T10:00:17.000Z", completedAt: "2026-12-18T10:01:02.000Z",
      }), "opencode",
    );
    fx.t3.prepare(`INSERT INTO orchestration_v2_projection_provider_threads VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
      "pt-exec", "t-exec", null, "opencode", "ps-exec", "active", 1, 1, "2026-12-18T10:01:02.000Z",
      JSON.stringify({ nativeThreadRef: { driver: "opencode", nativeId: "ses_exec_1" } }),
      "opencode", "opencode",
    );
    fx.oc.prepare(`INSERT INTO message VALUES (?, ?, ?, ?, ?)`).run(
      "m1", "ses_exec_1", Date.parse("2026-12-18T10:00:20.000Z"), Date.parse("2026-12-18T10:01:00.000Z"),
      JSON.stringify({
        role: "assistant", providerID: "mlx-serve", modelID: "qwen4-35b-a3b-uncensored",
        tokens: { input: 2500, output: 800, reasoning: 300, cache: { read: 10000, write: 0 }, total: 13600 },
      }),
    );

    // 3. Reviewer: Antigravity Gemini 4 Neon (High) with duplicate responseId check
    fx.t3.prepare(`INSERT INTO orchestration_v2_projection_runs VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
      "run:rev:1", "t-rev", 1, "antigravity", "pt-rev", "completed",
      "2026-12-18T10:01:03.000Z", "2026-12-18T10:01:28.000Z",
      JSON.stringify({
        id: "run:rev:1", threadId: "t-rev", ordinal: 1, providerInstanceId: "antigravity",
        modelSelection: { instanceId: "antigravity", model: "gemini-4-neon", options: [{ id: "thought_level", value: "high" }] },
        startedAt: "2026-12-18T10:01:03.000Z", completedAt: "2026-12-18T10:01:28.000Z",
      }), "antigravity",
    );
    fx.t3.prepare(`INSERT INTO orchestration_v2_projection_provider_threads VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
      "pt-rev", "t-rev", null, "antigravity", "ps-rev", "active", 1, 1, "2026-12-18T10:01:28.000Z",
      JSON.stringify({ nativeThreadRef: { driver: "antigravity", nativeId: "ag-conv-1" } }),
      "antigravity", "antigravity",
    );
    const agDb = new DatabaseSync(join(fx.agDir, "ag-conv-1.db"));
    agDb.exec("CREATE TABLE gen_metadata (idx INTEGER PRIMARY KEY, data BLOB, size INTEGER DEFAULT 0);");
    const b1 = makeAntigravityBlob({ input: 3000, cacheRead: 5000, output: 600, reasoning: 400, responseId: "resp-A" });
    const b2 = makeAntigravityBlob({ input: 500, cacheRead: 8000, output: 200, reasoning: 100, responseId: "resp-B" });
    agDb.prepare("INSERT INTO gen_metadata (idx, data, size) VALUES (?, ?, ?)").run(0, b1, b1.length);
    agDb.prepare("INSERT INTO gen_metadata (idx, data, size) VALUES (?, ?, ?)").run(1, b1, b1.length); // duplicate responseId
    agDb.prepare("INSERT INTO gen_metadata (idx, data, size) VALUES (?, ?, ?)").run(2, b2, b2.length);
    agDb.close();

    // 4. Extra reviewer pass on Codex to verify cached tokens are not double-counted
    fx.t3.prepare(`INSERT INTO orchestration_v2_projection_runs VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
      "run:codex:1", "t-codex", 1, "codex", "pt-codex", "completed",
      "2026-12-18T10:02:00.000Z", "2026-12-18T10:02:10.000Z",
      JSON.stringify({
        id: "run:codex:1", threadId: "t-codex", ordinal: 1, providerInstanceId: "codex",
        modelSelection: { instanceId: "codex", model: "gpt-6.3-astra", options: [{ id: "reasoningEffort", value: "high" }] },
        startedAt: "2026-12-18T10:02:00.000Z", completedAt: "2026-12-18T10:02:10.000Z",
      }), "codex",
    );
    fx.t3.prepare(`INSERT INTO orchestration_v2_projection_provider_threads VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
      "pt-codex", "t-codex", null, "codex", "ps-codex", "active", 1, 1, "2026-12-18T10:02:10.000Z",
      JSON.stringify({ nativeThreadRef: { driver: "codex", nativeId: "codex-id-1" } }),
      "codex", "codex",
    );
    writeFileSync(join(fx.codexDir, "2026/12/18/rollout-2026-12-18T10-02-00-codex-id-1.jsonl"), JSON.stringify({
      timestamp: "2026-12-18T10:02:10.000Z",
      type: "event_msg",
      payload: {
        type: "token_count",
        info: {
          total_token_usage: {
            input_tokens: 10000,
            cached_input_tokens: 7000,
            cache_write_input_tokens: 0,
            output_tokens: 500,
            reasoning_output_tokens: 200,
            total_tokens: 10500,
          },
        },
      },
    }) + "\n");

    fx.t3.close();
    fx.oc.close();

    const jsonOut = runCollector([
      "--t3-db", fx.t3DbPath,
      "--opencode-db", fx.ocDbPath,
      "--antigravity-dir", fx.agDir,
      "--claude-dir", fx.claudeDir,
      "--codex-dir", fx.codexDir,
      "--since", "2026-12-18T10:00:00.000Z",
      "--role", "orchestrator:t-orch",
      "--role", "executor:t-exec",
      "--role", "reviewer:t-rev",
      "--role", "auditor:t-codex",
      "--format", "json",
    ]);
    const report = JSON.parse(jsonOut);
    assert.equal(report.entries.length, 4);

    const orch = report.entries.find((e) => e.role === "orchestrator");
    assert.equal(orch.model, "claude-fable-5-2 (effort=high)");
    assert.equal(orch.durationMs, 15000);
    assert.equal(orch.tokens.status, "exact");
    assert.equal(orch.tokens.input, 1200);
    assert.equal(orch.tokens.cacheRead, 4000);
    assert.equal(orch.tokens.cacheWrite, 300);
    assert.equal(orch.tokens.output, 450);
    assert.equal(orch.tokens.total, 5950);

    const exec = report.entries.find((e) => e.role === "executor");
    assert.equal(exec.model, "mlx-serve/qwen4-35b-a3b-uncensored");
    assert.equal(exec.durationMs, 45000);
    assert.equal(exec.tokens.input, 2500);
    assert.equal(exec.tokens.cacheRead, 10000);
    assert.equal(exec.tokens.output, 800);
    assert.equal(exec.tokens.reasoning, 300);
    assert.equal(exec.tokens.total, 13600);

    const rev = report.entries.find((e) => e.role === "reviewer");
    assert.equal(rev.model, "gemini-4-neon (thought_level=high)");
    assert.equal(rev.durationMs, 25000);
    assert.equal(rev.tokens.input, 3500);
    assert.equal(rev.tokens.cacheRead, 13000);
    assert.equal(rev.tokens.output, 800);
    assert.equal(rev.tokens.reasoning, 500);
    assert.equal(rev.tokens.total, 17300);

    const aud = report.entries.find((e) => e.role === "auditor");
    assert.equal(aud.tokens.input, 3000);
    assert.equal(aud.tokens.cacheRead, 7000);
    assert.equal(aud.tokens.output, 500);
    assert.equal(aud.tokens.reasoning, 200);
    assert.equal(aud.tokens.total, 10500);

    assert.equal(report.totals.durationMs, 95000);
    assert.equal(report.totals.tokens.total, 5950 + 13600 + 17300 + 10500);

    // Also verify Markdown report rendering
    const md = runCollector([
      "--t3-db", fx.t3DbPath,
      "--opencode-db", fx.ocDbPath,
      "--antigravity-dir", fx.agDir,
      "--claude-dir", fx.claudeDir,
      "--codex-dir", fx.codexDir,
      "--since", "2026-12-18T10:00:00.000Z",
      "--role", "orchestrator:t-orch",
      "--role", "executor:t-exec",
      "--role", "reviewer:t-rev",
      "--format", "markdown",
    ]);
    assert.match(md, /claude-fable-5-2 \(effort=high\)/);
    assert.match(md, /mlx-serve\/qwen4-35b-a3b-uncensored/);
    assert.match(md, /gemini-4-neon \(thought_level=high\)/);
    assert.match(md, /\| \*\*Total\*\* \|/);
    assert.match(md, /1m 25s/);
  } finally {
    rmSync(fx.root, { recursive: true, force: true });
  }
});

test("supports manual entries, aggregates multiple passes per role, and marks missing logs unavailable", () => {
  const fx = createFixtureRoot();
  try {
    fx.t3.prepare(`INSERT INTO orchestration_v2_projection_runs VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
      "run:miss:1", "t-miss", 1, "claudeAgent", "pt-miss", "completed",
      "2026-12-18T10:00:00.000Z", "2026-12-18T10:00:12.000Z",
      JSON.stringify({
        id: "run:miss:1", threadId: "t-miss", ordinal: 1, providerInstanceId: "claudeAgent",
        modelSelection: { instanceId: "claudeAgent", model: "claude-fable-5-2" },
        startedAt: "2026-12-18T10:00:00.000Z", completedAt: "2026-12-18T10:00:12.000Z",
      }), "claudeAgent",
    );
    fx.t3.close();
    fx.oc.close();

    const jsonOut = runCollector([
      "--t3-db", fx.t3DbPath,
      "--claude-dir", fx.claudeDir,
      "--role", "orchestrator:t-miss",
      "--entry", JSON.stringify({ role: "executor", provider: "ollama", model: "qwen4:35b-a3b", durationMs: 20000, inputTokens: 1000, outputTokens: 400 }),
      "--entry", JSON.stringify({ role: "executor", provider: "ollama", model: "qwen4:35b-a3b", durationMs: 10000, inputTokens: 500, outputTokens: 200 }),
      "--format", "json",
    ]);
    const report = JSON.parse(jsonOut);
    const orch = report.byRoleModel.find((r) => r.role === "orchestrator");
    assert.equal(orch.tokens.status, "unavailable");
    assert.equal(orch.durationMs, 12000);

    const exec = report.byRoleModel.find((r) => r.role === "executor");
    assert.equal(exec.passes, 2);
    assert.equal(exec.durationMs, 30000);
    assert.equal(exec.tokens.input, 1500);
    assert.equal(exec.tokens.output, 600);
    assert.equal(exec.tokens.total, 2100);
    assert.equal(report.totals.tokens.partial, true);

    const md = runCollector([
      "--t3-db", fx.t3DbPath,
      "--claude-dir", fx.claudeDir,
      "--role", "orchestrator:t-miss",
      "--entry", JSON.stringify({ role: "executor", provider: "ollama", model: "qwen4:35b-a3b", durationMs: 20000, inputTokens: 1000, outputTokens: 400 }),
      "--format", "markdown",
    ]);
    assert.match(md, /unavailable/i);
  } finally {
    rmSync(fx.root, { recursive: true, force: true });
  }
});
