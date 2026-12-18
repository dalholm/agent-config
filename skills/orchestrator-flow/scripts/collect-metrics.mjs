#!/usr/bin/env node
/**
 * collect-metrics.mjs — Extract exact per-model token usage and wall-clock duration
 * for orchestrator-flow runs across T3 Code and standalone agent harnesses.
 *
 * Usage:
 *   collect-metrics.mjs \
 *     --role orchestrator:<t3ThreadId>[:<runOrdinal>] \
 *     --role executor:<t3ThreadId> \
 *     --role reviewer:<t3ThreadId> \
 *     [--session <role>:<provider>:<nativeId>] \
 *     [--entry '{"role":"executor","model":"...","durationMs":12000,"inputTokens":500,"outputTokens":200}'] \
 *     [--since <isoTimestamp>] \
 *     [--format markdown|json]
 */

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

const HOME = process.env.HOME || homedir();

function parseArgs(argv) {
  const opts = {
    roles: [],
    sessions: [],
    entries: [],
    since: null,
    format: "markdown",
    t3Db: join(HOME, ".t3/userdata/statev2.sqlite"),
    opencodeDb: join(HOME, ".local/share/opencode/opencode.db"),
    antigravityDir: null,
    claudeDir: join(HOME, ".claude/projects"),
    codexDir: join(HOME, ".codex/sessions"),
    piDir: join(HOME, ".pi/agent/sessions"),
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = () => {
      if (i + 1 >= argv.length) throw new Error(`Missing value for ${arg}`);
      return argv[++i];
    };
    switch (arg) {
      case "--role":
        opts.roles.push(next());
        break;
      case "--session":
        opts.sessions.push(next());
        break;
      case "--entry":
        opts.entries.push(JSON.parse(next()));
        break;
      case "--since":
        opts.since = next();
        break;
      case "--format":
        opts.format = next();
        break;
      case "--t3-db":
        opts.t3Db = next();
        break;
      case "--opencode-db":
        opts.opencodeDb = next();
        break;
      case "--antigravity-dir":
        opts.antigravityDir = next();
        break;
      case "--claude-dir":
        opts.claudeDir = next();
        break;
      case "--codex-dir":
        opts.codexDir = next();
        break;
      case "--pi-dir":
        opts.piDir = next();
        break;
      case "--help":
      case "-h":
        console.log(
          "Usage: collect-metrics.mjs [--role role:threadId[:ordinal]] [--session role:provider:nativeId] [--entry json] [--since iso] [--format markdown|json]",
        );
        process.exit(0);
      default:
        throw new Error(`Unknown argument: ${arg}`);
    }
  }
  if (!["markdown", "json"].includes(opts.format)) {
    throw new Error(`Unsupported format: ${opts.format}`);
  }
  return opts;
}

function emptyTokens(status = "unavailable") {
  return {
    status,
    input: 0,
    cacheRead: 0,
    cacheWrite: 0,
    output: 0,
    reasoning: 0,
    total: 0,
  };
}

function parseIsoMs(iso) {
  if (!iso) return null;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : null;
}

function formatModel(modelSelection, fallbackModel = "unknown") {
  if (!modelSelection) return fallbackModel;
  const base = modelSelection.model || fallbackModel;
  const opts = Array.isArray(modelSelection.options)
    ? modelSelection.options.filter((o) => o && o.id && o.value !== undefined && o.value !== null && o.value !== "")
    : [];
  const relevant = opts.filter((o) =>
    ["effort", "thought_level", "reasoningEffort", "variant"].includes(o.id),
  );
  if (!relevant.length) return base;
  return `${base} (${relevant.map((o) => `${o.id}=${o.value}`).join(", ")})`;
}

// --- Minimal protobuf reader for Antigravity gen_metadata blobs ---
function parseProtobuf(buf, depth = 0) {
  let i = 0;
  const fields = [];
  while (i < buf.length) {
    let tag = 0n;
    let shift = 0n;
    while (i < buf.length) {
      const b = buf[i++];
      tag |= BigInt(b & 0x7f) << shift;
      if ((b & 0x80) === 0) break;
      shift += 7n;
    }
    const fieldNum = Number(tag >> 3n);
    const wire = Number(tag & 7n);
    if (wire === 0) {
      let val = 0n;
      let s = 0n;
      while (i < buf.length) {
        const b = buf[i++];
        val |= BigInt(b & 0x7f) << s;
        if ((b & 0x80) === 0) break;
        s += 7n;
      }
      fields.push({ f: fieldNum, wire: 0, val: Number(val) });
    } else if (wire === 2) {
      let len = 0n;
      let s = 0n;
      while (i < buf.length) {
        const b = buf[i++];
        len |= BigInt(b & 0x7f) << s;
        if ((b & 0x80) === 0) break;
        s += 7n;
      }
      const n = Number(len);
      if (n < 0 || i + n > buf.length) break;
      const sub = buf.subarray(i, i + n);
      i += n;
      fields.push({ f: fieldNum, wire: 2, buf: sub, depth });
    } else if (wire === 1) {
      i += 8;
    } else if (wire === 5) {
      i += 4;
    } else {
      break;
    }
  }
  return fields;
}

function findAntigravityDb(nativeId, explicitDir) {
  const candidates = [];
  if (explicitDir) {
    candidates.push(join(explicitDir, `${nativeId}.db`));
  }
  const providersRoot = join(HOME, ".t3/userdata/providers/antigravity");
  if (existsSync(providersRoot)) {
    for (const entry of readdirSync(providersRoot)) {
      candidates.push(join(providersRoot, entry, "antigravity-acp/conversations", `${nativeId}.db`));
    }
  }
  candidates.push(join(HOME, ".gemini/antigravity/conversations", `${nativeId}.db`));
  candidates.push(join(HOME, ".gemini/antigravity-cli/conversations", `${nativeId}.db`));
  return candidates.find((p) => existsSync(p)) || null;
}

function readAntigravityTokens(nativeId, explicitDir) {
  const dbPath = findAntigravityDb(nativeId, explicitDir);
  if (!dbPath) return emptyTokens("unavailable");
  let db;
  try {
    db = new DatabaseSync(dbPath, { readOnly: true });
    const rows = db.prepare("SELECT idx, data FROM gen_metadata ORDER BY idx ASC").all();
    const seenIds = new Set();
    const out = emptyTokens("exact");
    let matched = 0;
    for (const row of rows) {
      if (!row.data) continue;
      const buf = Buffer.from(row.data);
      const top = parseProtobuf(buf);
      for (const f1 of top.filter((x) => x.f === 1 && x.wire === 2)) {
        const resp = parseProtobuf(f1.buf, 1);
        for (const f4 of resp.filter((x) => x.f === 4 && x.wire === 2)) {
          const usage = parseProtobuf(f4.buf, 2);
          const respIdField = usage.find((x) => x.f === 7 && x.wire === 2);
          const respId = respIdField ? respIdField.buf.toString("utf8") : `idx:${row.idx}`;
          if (seenIds.has(respId)) continue;
          seenIds.add(respId);

          const input = usage.find((x) => x.f === 2 && x.wire === 0)?.val ?? 0;
          const output = usage.find((x) => x.f === 3 && x.wire === 0)?.val ?? 0;
          const cacheRead = usage.find((x) => x.f === 5 && x.wire === 0)?.val ?? 0;
          const reasoning = usage.find((x) => x.f === 9 && x.wire === 0)?.val ?? 0;
          if (input || output || cacheRead || reasoning) {
            out.input += input;
            out.cacheRead += cacheRead;
            out.output += output;
            out.reasoning += reasoning;
            out.total += input + cacheRead + output;
            matched++;
          }
        }
      }
    }
    return matched > 0 ? out : emptyTokens("unavailable");
  } catch {
    return emptyTokens("unavailable");
  } finally {
    db?.close();
  }
}

function readOpencodeTokens(nativeId, opencodeDbPath, sinceMs) {
  if (!existsSync(opencodeDbPath)) return { tokens: emptyTokens("unavailable"), model: null, durationMs: null };
  let db;
  try {
    db = new DatabaseSync(opencodeDbPath, { readOnly: true });
    const rows = db.prepare("SELECT time_created, time_updated, data FROM message WHERE session_id = ? ORDER BY time_created ASC").all(nativeId);
    const out = emptyTokens("exact");
    let matched = 0;
    let model = null;
    let minStart = null;
    let maxEnd = null;
    for (const row of rows) {
      let data;
      try { data = JSON.parse(row.data); } catch { continue; }
      if (data.role !== "assistant" || !data.tokens) continue;
      const created = data.time?.created ?? row.time_created;
      if (sinceMs !== null && created && created < sinceMs) continue;
      const completed = data.time?.completed ?? row.time_updated ?? created;
      if (created && (minStart === null || created < minStart)) minStart = created;
      if (completed && (maxEnd === null || completed > maxEnd)) maxEnd = completed;
      if (data.modelID) {
        model = data.providerID ? `${data.providerID}/${data.modelID}` : data.modelID;
      }
      const t = data.tokens;
      const input = Number(t.input || 0);
      const output = Number(t.output || 0);
      const reasoning = Number(t.reasoning || 0);
      const cacheRead = Number(t.cache?.read || 0);
      const cacheWrite = Number(t.cache?.write || 0);
      const total = Number(t.total ?? (input + output + reasoning + cacheRead + cacheWrite));
      out.input += input;
      out.output += output;
      out.reasoning += reasoning;
      out.cacheRead += cacheRead;
      out.cacheWrite += cacheWrite;
      out.total += total;
      matched++;
    }
    const durationMs = minStart !== null && maxEnd !== null && maxEnd >= minStart ? maxEnd - minStart : null;
    return {
      tokens: matched > 0 ? out : emptyTokens("unavailable"),
      model,
      durationMs,
    };
  } catch {
    return { tokens: emptyTokens("unavailable"), model: null, durationMs: null };
  } finally {
    db?.close();
  }
}

function findFileRecursive(root, predicate, maxDepth = 4) {
  if (!root || !existsSync(root)) return null;
  const queue = [{ dir: root, depth: 0 }];
  while (queue.length) {
    const { dir, depth } = queue.shift();
    let entries;
    try { entries = readdirSync(dir, { withFileTypes: true }); } catch { continue; }
    for (const entry of entries) {
      const full = join(dir, entry.name);
      if (entry.isFile() && predicate(entry.name, full)) return full;
      if (entry.isDirectory() && depth < maxDepth) {
        queue.push({ dir: full, depth: depth + 1 });
      }
    }
  }
  return null;
}

function readClaudeTokens(nativeId, claudeDir, sinceMs) {
  const file = findFileRecursive(claudeDir, (name) => name === `${nativeId}.jsonl`, 3);
  if (!file) return { tokens: emptyTokens("unavailable"), model: null };
  try {
    const lines = readFileSync(file, "utf8").split("\n").filter(Boolean);
    const byMsgId = new Map();
    let model = null;
    for (const line of lines) {
      let rec;
      try { rec = JSON.parse(line); } catch { continue; }
      const ts = parseIsoMs(rec.timestamp);
      if (sinceMs !== null && ts !== null && ts < sinceMs) continue;
      const msg = rec.message;
      if (!msg || msg.role !== "assistant" || !msg.usage) continue;
      if (msg.model) model = msg.model;
      const key = msg.id || `line:${byMsgId.size}`;
      const u = msg.usage;
      const prev = byMsgId.get(key);
      // Streamed updates for the same message.id carry increasing output_tokens; keep latest/highest.
      if (!prev || Number(u.output_tokens || 0) >= Number(prev.output_tokens || 0)) {
        byMsgId.set(key, u);
      }
    }
    if (byMsgId.size === 0) return { tokens: emptyTokens("unavailable"), model };
    const out = emptyTokens("exact");
    for (const u of byMsgId.values()) {
      const input = Number(u.input_tokens || 0);
      const cacheRead = Number(u.cache_read_input_tokens || 0);
      const cacheWrite = Number(u.cache_creation_input_tokens || 0);
      const output = Number(u.output_tokens || 0);
      out.input += input;
      out.cacheRead += cacheRead;
      out.cacheWrite += cacheWrite;
      out.output += output;
      out.total += input + cacheRead + cacheWrite + output;
    }
    return { tokens: out, model };
  } catch {
    return { tokens: emptyTokens("unavailable"), model: null };
  }
}

function readCodexTokens(nativeId, codexDir, sinceMs) {
  const file = findFileRecursive(codexDir, (name) => name.includes(nativeId) && name.endsWith(".jsonl"), 5);
  if (!file) return { tokens: emptyTokens("unavailable"), model: null };
  try {
    const lines = readFileSync(file, "utf8").split("\n").filter(Boolean);
    let baseline = null;
    let latest = null;
    let model = null;
    for (const line of lines) {
      let rec;
      try { rec = JSON.parse(line); } catch { continue; }
      if (rec.type === "turn_context" && rec.payload?.model) model = rec.payload.model;
      if (rec.type !== "event_msg" || rec.payload?.type !== "token_count") continue;
      const totalUsage = rec.payload?.info?.total_token_usage;
      if (!totalUsage) continue;
      const ts = parseIsoMs(rec.timestamp);
      if (sinceMs !== null && ts !== null && ts < sinceMs) {
        baseline = totalUsage;
      } else {
        latest = totalUsage;
      }
    }
    if (!latest) return { tokens: emptyTokens("unavailable"), model };
    const diff = (k) => Math.max(0, Number(latest[k] || 0) - Number(baseline?.[k] || 0));
    const totalInput = diff("input_tokens");
    const cacheRead = diff("cached_input_tokens");
    const cacheWrite = diff("cache_write_input_tokens");
    const output = diff("output_tokens");
    const reasoning = diff("reasoning_output_tokens");
    const uncachedInput = Math.max(0, totalInput - cacheRead);
    const total = diff("total_tokens") || (uncachedInput + cacheRead + cacheWrite + output);
    return {
      tokens: {
        status: "exact",
        input: uncachedInput,
        cacheRead,
        cacheWrite,
        output,
        reasoning,
        total,
      },
      model,
    };
  } catch {
    return { tokens: emptyTokens("unavailable"), model: null };
  }
}

function readPiTokens(nativeId, piDir, sinceMs) {
  const file = existsSync(nativeId) && statSync(nativeId).isFile()
    ? nativeId
    : findFileRecursive(piDir, (name) => name.includes(nativeId) && name.endsWith(".jsonl"), 4);
  if (!file) return { tokens: emptyTokens("unavailable"), model: null };
  try {
    const lines = readFileSync(file, "utf8").split("\n").filter(Boolean);
    const out = emptyTokens("exact");
    let matched = 0;
    let model = null;
    for (const line of lines) {
      let rec;
      try { rec = JSON.parse(line); } catch { continue; }
      const ts = parseIsoMs(rec.timestamp || rec.message?.timestamp);
      if (sinceMs !== null && ts !== null && ts < sinceMs) continue;
      const msg = rec.message || rec;
      if (msg.role !== "assistant" || !msg.usage) continue;
      if (msg.model) model = msg.provider ? `${msg.provider}/${msg.model}` : msg.model;
      const u = msg.usage;
      const input = Number(u.input || u.inputTokens || 0);
      const output = Number(u.output || u.outputTokens || 0);
      const cacheRead = Number(u.cacheRead || 0);
      const cacheWrite = Number(u.cacheWrite || 0);
      const reasoning = Number(u.reasoning || 0);
      const total = Number(u.totalTokens ?? (input + output + cacheRead + cacheWrite));
      out.input += input;
      out.output += output;
      out.cacheRead += cacheRead;
      out.cacheWrite += cacheWrite;
      out.reasoning += reasoning;
      out.total += total;
      matched++;
    }
    return { tokens: matched > 0 ? out : emptyTokens("unavailable"), model };
  } catch {
    return { tokens: emptyTokens("unavailable"), model: null };
  }
}

function resolveNativeUsage(driver, nativeId, opts, sinceMs) {
  if (!nativeId) return { tokens: emptyTokens("unavailable"), model: null, durationMs: null };
  switch (driver) {
    case "antigravity":
      return { tokens: readAntigravityTokens(nativeId, opts.antigravityDir), model: null, durationMs: null };
    case "opencode":
      return readOpencodeTokens(nativeId, opts.opencodeDb, sinceMs);
    case "claudeAgent":
    case "claude":
      return { ...readClaudeTokens(nativeId, opts.claudeDir, sinceMs), durationMs: null };
    case "codex":
      return { ...readCodexTokens(nativeId, opts.codexDir, sinceMs), durationMs: null };
    case "pi":
      return { ...readPiTokens(nativeId, opts.piDir, sinceMs), durationMs: null };
    default:
      return { tokens: emptyTokens("unavailable"), model: null, durationMs: null };
  }
}

function resolveT3Role(spec, opts, sinceMs) {
  // Format: role:threadId[:ordinal]  (threadId itself may contain colons like thread:delegated-task:...)
  const firstColon = spec.indexOf(":");
  if (firstColon <= 0) throw new Error(`Invalid --role format (expected role:threadId): ${spec}`);
  const role = spec.slice(0, firstColon);
  let threadId = spec.slice(firstColon + 1);
  let runOrdinal = null;
  const trailingOrdinal = threadId.match(/:(\d+)$/);
  if (trailingOrdinal && !threadId.startsWith("thread:")) {
    runOrdinal = Number(trailingOrdinal[1]);
    threadId = threadId.slice(0, -trailingOrdinal[0].length);
  }

  if (!existsSync(opts.t3Db)) {
    return {
      role,
      provider: "unknown",
      model: "unknown",
      threadId,
      nativeSessionId: null,
      durationMs: null,
      inProgress: false,
      tokens: emptyTokens("unavailable"),
    };
  }

  const db = new DatabaseSync(opts.t3Db, { readOnly: true });
  try {
    let runRows = db.prepare(
      "SELECT ordinal, provider, provider_instance_id, status, requested_at, completed_at, payload_json FROM orchestration_v2_projection_runs WHERE thread_id = ? ORDER BY ordinal ASC",
    ).all(threadId);

    if (runOrdinal !== null) {
      runRows = runRows.filter((r) => r.ordinal === runOrdinal);
    } else if (sinceMs !== null) {
      runRows = runRows.filter((r) => {
        const payload = JSON.parse(r.payload_json);
        const ts = parseIsoMs(payload.startedAt || r.requested_at);
        return ts === null || ts >= sinceMs;
      });
    }

    let durationMs = 0;
    let hasDuration = false;
    let inProgress = false;
    let provider = "unknown";
    let model = "unknown";

    for (const row of runRows) {
      const payload = JSON.parse(row.payload_json);
      provider = payload.providerInstanceId || row.provider_instance_id || row.provider || provider;
      model = formatModel(payload.modelSelection, model);
      const start = parseIsoMs(payload.startedAt || row.requested_at);
      const end = parseIsoMs(payload.completedAt || row.completed_at);
      if (start !== null) {
        if (end !== null && end >= start) {
          durationMs += end - start;
          hasDuration = true;
        } else if (row.status === "running" || row.status === "starting") {
          durationMs += Math.max(0, Date.now() - start);
          hasDuration = true;
          inProgress = true;
        }
      }
    }

    const ptRow = db.prepare(
      "SELECT driver, provider, payload_json FROM orchestration_v2_projection_provider_threads WHERE thread_id = ? ORDER BY updated_at DESC LIMIT 1",
    ).get(threadId);

    let driver = provider;
    let nativeId = null;
    if (ptRow) {
      const pt = JSON.parse(ptRow.payload_json);
      driver = pt.nativeThreadRef?.driver || ptRow.driver || ptRow.provider || driver;
      nativeId = pt.nativeThreadRef?.nativeId || null;
    }

    const usage = resolveNativeUsage(driver, nativeId, opts, sinceMs);
    if (model === "unknown" && usage.model) model = usage.model;
    if (!hasDuration && usage.durationMs !== null) {
      durationMs = usage.durationMs;
      hasDuration = true;
    }

    return {
      role,
      provider,
      driver,
      model,
      threadId,
      nativeSessionId: nativeId,
      durationMs: hasDuration ? durationMs : null,
      inProgress,
      tokens: usage.tokens,
    };
  } finally {
    db.close();
  }
}

function resolveDirectSession(spec, opts, sinceMs) {
  const parts = spec.split(":");
  if (parts.length < 3) {
    throw new Error(`Invalid --session format (expected role:provider:nativeId): ${spec}`);
  }
  const role = parts[0];
  const driver = parts[1];
  const nativeId = parts.slice(2).join(":");
  const usage = resolveNativeUsage(driver, nativeId, opts, sinceMs);
  return {
    role,
    provider: driver,
    driver,
    model: usage.model || "unknown",
    threadId: null,
    nativeSessionId: nativeId,
    durationMs: usage.durationMs,
    inProgress: false,
    tokens: usage.tokens,
  };
}

function resolveManualEntry(raw) {
  const input = Number(raw.inputTokens ?? raw.tokens?.input ?? 0);
  const cacheRead = Number(raw.cacheReadTokens ?? raw.tokens?.cacheRead ?? 0);
  const cacheWrite = Number(raw.cacheWriteTokens ?? raw.tokens?.cacheWrite ?? 0);
  const output = Number(raw.outputTokens ?? raw.tokens?.output ?? 0);
  const reasoning = Number(raw.reasoningTokens ?? raw.tokens?.reasoning ?? 0);
  const hasTokens =
    raw.tokens !== undefined ||
    raw.inputTokens !== undefined ||
    raw.outputTokens !== undefined ||
    raw.totalTokens !== undefined;
  const total = Number(raw.totalTokens ?? raw.tokens?.total ?? (input + cacheRead + cacheWrite + output));
  return {
    role: raw.role || "unknown",
    provider: raw.provider || "manual",
    driver: raw.provider || "manual",
    model: raw.model || "unknown",
    threadId: raw.threadId || null,
    nativeSessionId: raw.sessionId || null,
    durationMs: raw.durationMs !== undefined ? Number(raw.durationMs) : null,
    inProgress: Boolean(raw.inProgress),
    tokens: hasTokens
      ? { status: "exact", input, cacheRead, cacheWrite, output, reasoning, total }
      : emptyTokens("unavailable"),
  };
}

function aggregate(entries) {
  const map = new Map();
  for (const e of entries) {
    const key = `${e.role}::${e.model}`;
    let row = map.get(key);
    if (!row) {
      row = {
        role: e.role,
        provider: e.provider,
        model: e.model,
        passes: 0,
        durationMs: null,
        inProgress: false,
        tokens: emptyTokens(e.tokens.status),
      };
      map.set(key, row);
    }
    row.passes += 1;
    if (e.inProgress) row.inProgress = true;
    if (e.durationMs !== null) {
      row.durationMs = (row.durationMs ?? 0) + e.durationMs;
    }
    if (e.tokens.status === "exact") {
      if (row.tokens.status !== "exact" && row.passes === 1) row.tokens.status = "exact";
      else if (row.tokens.status === "unavailable") row.tokens.status = "partial";
      row.tokens.input += e.tokens.input;
      row.tokens.cacheRead += e.tokens.cacheRead;
      row.tokens.cacheWrite += e.tokens.cacheWrite;
      row.tokens.output += e.tokens.output;
      row.tokens.reasoning += e.tokens.reasoning;
      row.tokens.total += e.tokens.total;
    } else if (row.tokens.status === "exact") {
      row.tokens.status = "partial";
    }
  }

  const byRoleModel = [...map.values()];
  const totals = {
    passes: entries.length,
    durationMs: 0,
    hasDuration: false,
    tokens: {
      input: 0,
      cacheRead: 0,
      cacheWrite: 0,
      output: 0,
      reasoning: 0,
      total: 0,
      partial: false,
    },
  };

  for (const r of byRoleModel) {
    if (r.durationMs !== null) {
      totals.durationMs += r.durationMs;
      totals.hasDuration = true;
    }
    if (r.tokens.status === "exact" || r.tokens.status === "partial") {
      totals.tokens.input += r.tokens.input;
      totals.tokens.cacheRead += r.tokens.cacheRead;
      totals.tokens.cacheWrite += r.tokens.cacheWrite;
      totals.tokens.output += r.tokens.output;
      totals.tokens.reasoning += r.tokens.reasoning;
      totals.tokens.total += r.tokens.total;
    }
    if (r.tokens.status !== "exact") {
      totals.tokens.partial = true;
    }
  }

  return { byRoleModel, totals };
}

function fmtInt(n) {
  return Math.round(n).toLocaleString("en-US");
}

function fmtDuration(ms, inProgress = false) {
  if (ms === null || ms === undefined) return "unavailable";
  const sec = ms / 1000;
  let text;
  if (sec < 60) {
    text = `${sec < 10 ? sec.toFixed(1) : Math.round(sec)}s`;
  } else {
    const mins = Math.floor(sec / 60);
    const rem = Math.round(sec % 60);
    text = `${mins}m ${rem}s`;
  }
  return inProgress ? `${text} (running)` : text;
}

function renderMarkdown(report) {
  const lines = [
    "| Role | Model | Passes | Input | Cache Read | Output | Reasoning | Total Tokens | Duration |",
    "| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
  ];
  for (const r of report.byRoleModel) {
    const tok = r.tokens;
    const isUnavail = tok.status === "unavailable";
    const suffix = tok.status === "partial" ? "*" : "";
    lines.push(
      `| ${r.role} | \`${r.model}\` | ${r.passes} | ${isUnavail ? "unavailable" : fmtInt(tok.input) + suffix} | ${isUnavail ? "—" : fmtInt(tok.cacheRead)} | ${isUnavail ? "—" : fmtInt(tok.output)} | ${isUnavail ? "—" : (tok.reasoning ? fmtInt(tok.reasoning) : "—")} | ${isUnavail ? "unavailable" : fmtInt(tok.total) + suffix} | ${fmtDuration(r.durationMs, r.inProgress)} |`,
    );
  }
  const t = report.totals;
  const totalSuffix = t.tokens.partial ? "*" : "";
  lines.push(
    `| **Total** | — | **${t.passes}** | **${fmtInt(t.tokens.input)}${totalSuffix}** | **${fmtInt(t.tokens.cacheRead)}** | **${fmtInt(t.tokens.output)}** | **${t.tokens.reasoning ? fmtInt(t.tokens.reasoning) : "—"}** | **${fmtInt(t.tokens.total)}${totalSuffix}** | **${t.hasDuration ? fmtDuration(t.durationMs) : "unavailable"}** |`,
  );
  if (t.tokens.partial) {
    lines.push("");
    lines.push("_* Partial total: one or more runs did not have locally accessible token logs._");
  }
  return lines.join("\n") + "\n";
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const sinceMs = parseIsoMs(opts.since);
  const entries = [
    ...opts.roles.map((spec) => resolveT3Role(spec, opts, sinceMs)),
    ...opts.sessions.map((spec) => resolveDirectSession(spec, opts, sinceMs)),
    ...opts.entries.map((raw) => resolveManualEntry(raw)),
  ];
  const { byRoleModel, totals } = aggregate(entries);
  const report = { entries, byRoleModel, totals };

  if (opts.format === "json") {
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  } else {
    process.stdout.write(renderMarkdown(report));
  }
}

main();
