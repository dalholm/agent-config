#!/usr/bin/env node
// Shared installation/removal of guidance. No bootstrap or permission policy.
import {
  existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, readlinkSync,
  renameSync, symlinkSync, unlinkSync, writeFileSync, chmodSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const home = process.env.HOME;
if (!home) throw new Error("HOME is required");
const command = process.argv[2];
const dry = process.argv.includes("--dry-run");
if (!["install", "remove", "preflight"].includes(command) ||
    process.argv.slice(3).some((arg) => arg !== "--dry-run")) {
  throw new Error("Usage: guidance.mjs install|remove|preflight [--dry-run]");
}
const removing = command === "remove";
const retired = new Set(["complexity-router"]);
const skillRoot = join(repo, "skills");
const names = readdirSync(skillRoot).filter((name) =>
  !retired.has(name) && existsSync(join(skillRoot, name, "SKILL.md"))).sort();
const previousCatalog = [
  "analyze-sessions", "code-review", "codebase-design", "diagnosing-bugs",
  "domain-modeling", "grill-me", "grill-with-docs", "grilling", "implement",
  "model-routing", "pdf-reader", "tdd", "to-spec", "web-debug", "youtube-transcript",
];
const previousNames = new Set([...names, ...retired, ...previousCatalog,
  ...readdirSync(join(repo, "deprecated/skills"))]);
const at = (rel) => join(home, rel);
const stat = (path) => { try { return lstatSync(path); } catch (e) {
  if (e.code === "ENOENT") return undefined;
  throw e;
} };
const target = (path) => stat(path)?.isSymbolicLink()
  ? resolve(dirname(path), readlinkSync(path)) : undefined;
const inside = (path, root) => path === root || path?.startsWith(`${root}/`);
const ownedSkill = (path) => [skillRoot, join(repo, "deprecated/skills")]
  .some((root) => inside(target(path), root));
const object = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const say = (text) => console.log(`${dry ? "would: " : ""}${text}`);
const jsonFiles = [at(".pi/agent/settings.json"), at(".config/opencode/opencode.jsonc"), at(".claude/settings.json")];
const loaded = new Map();

// Parse and validate every edited shape before even cleaning dangling links.
for (const file of jsonFiles) {
  if (stat(file)?.isSymbolicLink()) throw new Error(`Refusing to replace symlinked settings: ${file}`);
  const raw = existsSync(file) ? readFileSync(file, "utf8") : undefined;
  let value;
  try { value = raw === undefined ? {} : JSON.parse(raw); }
  catch { throw new Error(`Cannot safely update ${file}: expected plain JSON (comments are not supported)`); }
  if (!object(value)) throw new Error(`Expected settings object: ${file}`);
  if (file === jsonFiles[0]) {
    for (const key of ["skills", "extensions"]) {
      if (value[key] !== undefined && (!Array.isArray(value[key]) || value[key].some((v) => typeof v !== "string")))
        throw new Error(`Expected string array ${key}: ${file}`);
    }
  } else if (file === jsonFiles[1]) {
    if (value.skills !== undefined && !object(value.skills)) throw new Error(`Expected skills object: ${file}`);
    if (value.skills?.paths !== undefined && (!Array.isArray(value.skills.paths) || value.skills.paths.some((v) => typeof v !== "string")))
      throw new Error(`Expected skills.paths string array: ${file}`);
  } else {
    if (value.hooks !== undefined && !object(value.hooks)) throw new Error(`Expected hooks object: ${file}`);
    if (value.hooks?.UserPromptSubmit !== undefined && (!Array.isArray(value.hooks.UserPromptSubmit) ||
      value.hooks.UserPromptSubmit.some((entry) => !object(entry) || !Array.isArray(entry.hooks) || entry.hooks.some((h) => !object(h)))))
      throw new Error(`Expected UserPromptSubmit hook entries: ${file}`);
  }
  loaded.set(file, { raw, value });
}
if (command === "preflight") process.exit(0);

function save(file, value) {
  const { raw } = loaded.get(file);
  if (raw === undefined && removing) return;
  if (raw !== undefined && JSON.stringify(JSON.parse(raw)) === JSON.stringify(value)) return;
  say(`update discovery in ${file}`);
  if (dry) return;
  mkdirSync(dirname(file), { recursive: true });
  const temp = `${file}.agent-config-${process.pid}.tmp`;
  const mode = stat(file)?.mode ?? 0o600;
  try {
    writeFileSync(temp, `${JSON.stringify(value, null, 2)}\n`, { mode, flag: "wx" });
    chmodSync(temp, mode);
    renameSync(temp, file);
  } finally { if (existsSync(temp)) unlinkSync(temp); }
}

function removeLink(path) {
  say(`remove retired guidance link ${path}`);
  if (!dry) unlinkSync(path);
}

function link(source, path, preserveCollision = false) {
  const current = stat(path);
  if (target(path) === source) return;
  if (current && preserveCollision && !inside(target(path), repo)) {
    say(`skip collision: ${path} (not owned by this checkout)`);
    return;
  }
  say(`link ${path} -> ${source}`);
  if (dry) return;
  mkdirSync(dirname(path), { recursive: true });
  if (current) {
    if (inside(target(path), repo)) unlinkSync(path);
    else renameSync(path, `${path}.bak-${Date.now()}-${process.pid}`);
  }
  symlinkSync(source, path);
}

const skillDestinations = [at(".claude/skills"), at(".codex/skills"), at(".agents/skills"), at(".gemini/config/skills")];
const piSkills = at(".pi/agent/skills");
for (const dest of [...skillDestinations, piSkills]) {
  if (!existsSync(dest)) continue;
  for (const name of readdirSync(dest)) {
    const path = join(dest, name);
    // Pi now discovers this catalog through settings; old per-skill links can
    // shadow refreshed skills even when their names remain active.
    if (ownedSkill(path) && (removing || !names.includes(name) || inside(target(path), join(repo, "deprecated/skills")) || dest === piSkills)) removeLink(path);
  }
}

const links = [
  ...[".claude/CLAUDE.md", ".codex/AGENTS.md", ".gemini/GEMINI.md",
    ".config/opencode/AGENTS.md", ".pi/agent/AGENTS.md"].map((p) => [join(repo, "AGENTS.md"), at(p)]),
  [join(repo, "docs"), at(".config/agent-config/docs")],
  [join(repo, "REVIEW.md"), at(".config/agent-config/REVIEW.md")],
  [join(repo, "model-routing.json"), at(".config/agent-config/model-routing.json")],
  [join(repo, "scripts/resolve-model-route.mjs"), at(".local/bin/agent-model-route")],
  [join(repo, "skills/orchestrator-flow/scripts/collect-metrics.mjs"), at(".local/bin/orchestrator-metrics")],
];
for (const [source, dest] of links) {
  if (removing) { if (target(dest) === source) removeLink(dest); }
  else link(source, dest);
}
if (!removing) {
  // Keep the native links and expose the same files to clients using .agents.
  for (const dest of skillDestinations) {
    for (const name of names) link(join(skillRoot, name), join(dest, name), true);
  }
}
for (const name of readdirSync(join(repo, "agents")).filter((n) => n.endsWith(".md"))) {
  const source = join(repo, "agents", name), dest = at(`.claude/agents/${name}`);
  if (removing) { if (target(dest) === source) removeLink(dest); }
  else link(source, dest, true);
}

const piFile = jsonFiles[0], pi = loaded.get(piFile).value;
const oldGroup = `!${at(".agents/skills")}/{`;
function isOldOwnedGroup(entry) {
  if (!entry.startsWith(oldGroup) || !entry.endsWith("}/**")) return false;
  return entry.slice(oldGroup.length, -4).split(",").every((name) => previousNames.has(name));
}
const excludeShared = (name) => `!${at(`.agents/skills/${name}`)}/**`;
const duplicates = names.map(excludeShared);
const orcaSkills = ["orca-*", "orchestration", "computer-use", "linear-tickets"];
// Old individual exclusions may be personal. Only migrate the complete, ordered
// installer block, including its Orca suffix when those files have been archived.
const configured = pi.skills ?? [];
const start = configured.indexOf(skillRoot);
if (start >= 0 && previousCatalog.every((name, i) => configured[start + 1 + i] === excludeShared(name))) {
  const end = start + 1 + previousCatalog.length;
  const hasOrca = orcaSkills.every((name, i) => configured[end + i] === excludeShared(name));
  configured.splice(start, end - start + (hasOrca ? orcaSkills.length : 0));
}
const skillExclusions = [];
for (const base of [at(".agents/skills"), piSkills]) {
  for (const name of orcaSkills) {
    // Prefix is unambiguous. Shared names require an actual Orca skill header.
    const file = join(base, name, "SKILL.md");
    if (name === "orca-*" || (existsSync(file) && /\bOrca\b/.test(readFileSync(file, "utf8").slice(0, 1600))))
      skillExclusions.push(`!${base}/${name}/**`);
  }
}
const extensionExclusions = [`!${at(".pi/agent/extensions")}/orca-*.{ts,js}`];
const managedSkills = new Set([...duplicates, ...skillExclusions]);
const retained = configured.filter((entry) => entry !== skillRoot &&
  entry !== join(repo, "deprecated/skills") &&
  entry !== at("develop/misc/skills/skills") && !isOldOwnedGroup(entry) && !managedSkills.has(entry));
pi.skills = removing ? retained : [...retained, skillRoot, ...duplicates, ...skillExclusions];
const keptExtensions = (pi.extensions ?? []).filter((entry) => !extensionExclusions.includes(entry));
if (!removing || pi.extensions !== undefined)
  pi.extensions = removing ? keptExtensions : [...keptExtensions, ...extensionExclusions];
if (removing && pi.skills.length === 0) delete pi.skills;
if (removing && pi.extensions?.length === 0) delete pi.extensions;
save(piFile, pi);

const ocFile = jsonFiles[1], oc = loaded.get(ocFile).value;
const paths = (oc.skills?.paths ?? []).filter((p) => p !== skillRoot && p !== join(repo, "deprecated/skills"));
if (!removing || oc.skills?.paths !== undefined) {
  oc.skills ??= {};
  oc.skills.paths = removing ? paths : [...paths, skillRoot];
  if (removing && !oc.skills.paths.length) delete oc.skills.paths;
  if (removing && !Object.keys(oc.skills).length) delete oc.skills;
}
say(`${removing ? "remove" : "register"} ${skillRoot} in skills.paths in ${ocFile}`);
save(ocFile, oc);

const claudeFile = jsonFiles[2], claude = loaded.get(claudeFile).value;
if (claude.hooks?.UserPromptSubmit) {
  const hook = join(repo, "hooks/router-reminder.sh");
  claude.hooks.UserPromptSubmit = claude.hooks.UserPromptSubmit.map((entry) => ({
    ...entry, hooks: entry.hooks.filter((h) => h.command !== hook),
  })).filter((entry) => entry.hooks.length);
  if (!claude.hooks.UserPromptSubmit.length) delete claude.hooks.UserPromptSubmit;
  if (!Object.keys(claude.hooks).length) delete claude.hooks;
  save(claudeFile, claude);
}
say("Guidance complete; permissions, models, packages, themes, and extension files were not changed.");
if (!removing) say("External app/plugin skill catalogs are not removed. Disable any separately installed Orca plugin in its owning app if it remains visible.");
