import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { loadSkillsFromDir, formatSkillsForPrompt } from "../pi/node_modules/@earendil-works/pi-coding-agent/dist/core/skills.js";
import { DefaultPackageManager } from "../pi/node_modules/@earendil-works/pi-coding-agent/dist/core/package-manager.js";
import { SettingsManager } from "../pi/node_modules/@earendil-works/pi-coding-agent/dist/core/settings-manager.js";

const repo = fileURLToPath(new URL("..", import.meta.url));
const automatic = [
  "code-review", "codebase-design", "diagnosing-bugs", "domain-modeling",
  "grilling", "orchestrator-flow", "t3-project", "tdd", "web-debug",
];
const manual = ["grill-with-docs", "to-spec"];

test("Pi loads the selected catalog but omits explicit workflows from the automatic prompt", () => {
  const { skills, diagnostics } = loadSkillsFromDir({ dir: join(repo, "skills"), source: "test" });
  assert.deepEqual(diagnostics, []);
  assert.deepEqual(skills.map((s) => s.name).sort(), [...automatic, ...manual].sort());
  const prompt = formatSkillsForPrompt(skills);
  for (const name of manual) {
    assert(skills.some((s) => s.name === name && s.disableModelInvocation));
    assert(!prompt.includes(`<name>${name}</name>`));
    const metadata = readFileSync(join(repo, "skills", name, "agents/openai.yaml"), "utf8");
    assert.match(metadata, /allow_implicit_invocation: false/);
  }
  for (const name of automatic) {
    assert(prompt.includes(`<name>${name}</name>`));
  }
});

test("Pi discovers its session tools and routing under the Pi runtime", () => {
  const { skills, diagnostics } = loadSkillsFromDir({ dir: join(repo, "pi/skills"), source: "test" });
  assert.deepEqual(diagnostics, []);
  for (const name of ["analyze-sessions", "model-routing"]) {
    assert(skills.some((skill) => skill.name === name), `missing Pi skill ${name}`);
  }
});

for (const linkedRuntime of [false, true]) test(`installed Pi discovery excludes Orca and duplicates (linked runtime: ${linkedRuntime})`, async () => {
  const home = mkdtempSync(join(tmpdir(), "guidance-loader-"));
  const before = process.env.HOME;
  process.env.HOME = home;
  try {
    const agentDir = join(home, ".pi/agent");
    mkdirSync(agentDir, { recursive: true });
    if (linkedRuntime) {
      const runtime = join(home, "runtime");
      mkdirSync(join(runtime, "extensions"), { recursive: true });
      mkdirSync(join(runtime, "skills/orca-emulator"), { recursive: true });
      writeFileSync(join(runtime, "skills/orca-emulator/SKILL.md"), "---\nname: orca-emulator\ndescription: Orca emulator\n---\nOrca\n");
      symlinkSync(join(runtime, "extensions"), join(agentDir, "extensions"));
      symlinkSync(join(runtime, "skills"), join(agentDir, "skills"));
    } else mkdirSync(join(agentDir, "extensions"));
    writeFileSync(join(agentDir, "extensions/orca-agent-status.ts"), "export default () => {};\n");
    writeFileSync(join(agentDir, "extensions/personal.ts"), "export default () => {};\n");
    mkdirSync(join(home, ".agents/skills"), { recursive: true });
    symlinkSync(join(repo, "skills/tdd"), join(home, ".agents/skills/tdd"));
    mkdirSync(join(home, ".agents/skills/orca-cli"));
    writeFileSync(join(home, ".agents/skills/orca-cli/SKILL.md"), "---\nname: orca-cli\ndescription: Orca CLI\n---\nOrca\n");
    execFileSync("bash", [join(repo, "install.sh"), "--refresh-guidance"], { env: { ...process.env, HOME: home } });
    const settings = JSON.parse(readFileSync(join(agentDir, "settings.json"), "utf8"));
    const manager = new DefaultPackageManager({ cwd: home, agentDir, settingsManager: SettingsManager.inMemory(settings) });
    const resources = await manager.resolve();
    const enabledExtensions = resources.extensions.filter((r) => r.enabled).map((r) => r.path);
    assert(enabledExtensions.some((p) => p.endsWith("personal.ts")));
    assert(!enabledExtensions.some((p) => p.includes("orca-agent-status")));
    const enabledSkills = resources.skills.filter((r) => r.enabled).map((r) => r.path);
    assert(!enabledSkills.some((p) => /orca-cli|orca-emulator/.test(p)));
    const tdd = enabledSkills.filter((p) => p.endsWith("/tdd/SKILL.md"));
    assert.deepEqual(tdd, [resolve(repo, "skills/tdd/SKILL.md")]);
    assert.equal(readFileSync(join(agentDir, "extensions/orca-agent-status.ts"), "utf8"), "export default () => {};\n");
  } finally {
    if (before === undefined) delete process.env.HOME; else process.env.HOME = before;
    rmSync(home, { recursive: true, force: true });
  }
});
