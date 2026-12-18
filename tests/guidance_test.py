"""Exercise guidance upgrades through the actual installer in disposable homes."""
import json
import os
from pathlib import Path
import subprocess
import tempfile
import unittest

REPO = Path(__file__).resolve().parents[1]


class GuidanceInstallTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory(prefix="guidance-")
        self.addCleanup(self.tmp.cleanup)
        self.home = Path(self.tmp.name) / "home with spaces"
        self.home.mkdir()
        self.env = dict(os.environ, HOME=str(self.home))

    def write(self, rel, data):
        path = self.home / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(data)
        return path

    def invoke(self, *args, script="install.sh", ok=True):
        result = subprocess.run(
            ["bash", str(REPO / script), *args], cwd=REPO, env=self.env,
            text=True, capture_output=True,
        )
        if ok:
            self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        else:
            self.assertNotEqual(result.returncode, 0, result.stdout + result.stderr)
        return result

    def snapshot(self):
        return {
            str(p.relative_to(self.home)): ("link", os.readlink(p)) if p.is_symlink()
            else ("file", p.read_bytes()) for p in self.home.rglob("*")
            if p.is_symlink() or p.is_file()
        }

    def test_refresh_preserves_preferences_and_removes_retired_owned_links(self):
        codex = self.write(".codex/config.toml", 'model = "personal"\n[features]\nx = true\n')
        models = self.write(".pi/agent/models.json", '{"personal":true}\n')
        self.write(".pi/agent/settings.json", json.dumps({
            "theme": "personal", "defaultProjectTrust": "always", "packages": ["npm:personal"],
            "defaultModel": "personal", "extensions": ["/custom/extension.ts"],
            "skills": ["/custom/skills", "!/custom/exclusion/**"],
        }))
        self.write(".config/opencode/opencode.jsonc", '{"permission":{"edit":"ask"},"skills":{"paths":["/custom/skills"]}}')
        self.write(".claude/settings.json", json.dumps({
            "permissions": {"defaultMode": "personal"},
            "hooks": {"UserPromptSubmit": [{"hooks": [
                {"type": "command", "command": str(REPO / "hooks/router-reminder.sh")},
                {"type": "command", "command": "/custom/hook"},
            ]}]},
        }))
        obsolete = self.home / ".codex/skills/complexity-router"
        obsolete.parent.mkdir(parents=True)
        obsolete.symlink_to(REPO / "skills/complexity-router")
        foreign = self.home / ".codex/skills/analyze-sessions"
        foreign.symlink_to(self.home / "foreign-missing-target")
        self.invoke("--refresh-guidance")
        self.assertEqual(codex.read_text(), 'model = "personal"\n[features]\nx = true\n')
        self.assertEqual(models.read_text(), '{"personal":true}\n')
        self.assertFalse(obsolete.is_symlink())
        self.assertEqual(os.readlink(foreign), str(self.home / "foreign-missing-target"))
        self.assertFalse((self.home / ".pi/agent/extensions").exists())
        pi = json.loads((self.home / ".pi/agent/settings.json").read_text())
        for key, expected in {"theme": "personal", "defaultProjectTrust": "always", "packages": ["npm:personal"], "defaultModel": "personal"}.items():
            self.assertEqual(pi[key], expected)
        self.assertIn("/custom/extension.ts", pi["extensions"])
        self.assertIn("!/custom/exclusion/**", pi["skills"])
        self.assertEqual(pi["skills"].count(str(REPO / "skills")), 1)
        claude = json.loads((self.home / ".claude/settings.json").read_text())
        self.assertEqual(claude["permissions"], {"defaultMode": "personal"})
        self.assertEqual(claude["hooks"]["UserPromptSubmit"][0]["hooks"], [{"type": "command", "command": "/custom/hook"}])
        before = self.snapshot()
        self.invoke("--refresh-guidance")
        self.assertEqual(self.snapshot(), before)

    def test_invalid_config_fails_before_any_write(self):
        self.write(".pi/agent/settings.json", "{broken")
        before = self.snapshot()
        self.invoke("--refresh-guidance", ok=False)
        self.assertEqual(self.snapshot(), before)

    def test_conflicting_flags_fail_before_any_write(self):
        for flag in ["--safe-profile", "--auto-approve"]:
            self.invoke("--refresh-guidance", flag, ok=False)
            self.assertEqual(self.snapshot(), {})

    def test_dry_run_does_not_write(self):
        self.invoke("--refresh-guidance", "--dry-run")
        self.assertEqual(self.snapshot(), {})

    def test_upgrade_and_uninstall_clean_stale_links_but_keep_foreign_content(self):
        for base in [".claude/skills", ".codex/skills", ".agents/skills", ".gemini/config/skills", ".pi/agent/skills"]:
            folder = self.home / base
            folder.mkdir(parents=True)
            (folder / "retired-custom-name").symlink_to(REPO / "skills/missing-old-skill")
            (folder / "orca-cli").symlink_to(REPO / "deprecated/skills/orca-cli")
            (folder / "foreign").symlink_to("/foreign/missing")
        local = self.write(".codex/skills/tdd/SKILL.md", "user owned\n")
        self.invoke("--refresh-guidance")
        for base in [".claude/skills", ".codex/skills", ".agents/skills", ".gemini/config/skills", ".pi/agent/skills"]:
            folder = self.home / base
            self.assertFalse((folder / "retired-custom-name").is_symlink())
            self.assertFalse((folder / "orca-cli").is_symlink())
            self.assertEqual(os.readlink(folder / "foreign"), "/foreign/missing")
        self.assertEqual(local.read_text(), "user owned\n")
        obsolete = self.home / ".codex/skills/removed-since-install"
        obsolete.symlink_to(REPO / "skills/removed-since-install")
        self.invoke("--keep-permissions", script="uninstall.sh")
        self.assertFalse(obsolete.is_symlink())
        self.assertFalse((self.home / ".config/agent-config/docs").is_symlink())
        self.assertEqual(local.read_text(), "user owned\n")

    def test_remove_old_pi_link_even_when_skill_name_is_still_active(self):
        old = self.home / ".pi/agent/skills/tdd"
        old.parent.mkdir(parents=True)
        old.symlink_to(REPO / "deprecated/skills/tdd")
        self.invoke("--refresh-guidance")
        self.assertFalse(old.is_symlink())

    def test_refresh_replaces_archived_shared_link_and_preserves_foreign_skill(self):
        old = self.home / ".agents/skills/tdd"
        old.parent.mkdir(parents=True)
        old.symlink_to(REPO / "deprecated/skills/tdd")
        foreign = self.write(".agents/skills/grilling/SKILL.md", "personal interview\n")
        self.invoke("--refresh-guidance")
        self.assertEqual(old.resolve(strict=True), REPO / "skills/tdd")
        self.assertEqual(foreign.read_text(), "personal interview\n")
        self.invoke("--keep-permissions", script="uninstall.sh")
        self.assertFalse(old.is_symlink())
        self.assertEqual(foreign.read_text(), "personal interview\n")

    def test_shared_catalog_upgrades_across_agents_and_uninstalls(self):
        bases = [".codex/skills", ".claude/skills", ".agents/skills", ".gemini/config/skills"]
        active = {p.parent.name for p in (REPO / "skills").glob("*/SKILL.md")}
        retired = {"analyze-sessions", "grill-me", "implement", "model-routing",
                   "pdf-reader", "youtube-transcript"}
        for base in bases:
            dest = self.home / base
            dest.mkdir(parents=True)
            for name in retired:
                (dest / name).symlink_to(REPO / "skills" / name)
        self.invoke("--refresh-guidance")
        for base in bases:
            dest = self.home / base
            self.assertEqual({p.name for p in dest.iterdir()}, active)
            for name in active:
                self.assertEqual((dest / name).resolve(strict=True), REPO / "skills" / name)
        oc = json.loads((self.home / ".config/opencode/opencode.jsonc").read_text())
        self.assertEqual(oc["skills"]["paths"], [str(REPO / "skills")])
        before = self.snapshot()
        self.invoke("--refresh-guidance")
        self.assertEqual(self.snapshot(), before)
        self.invoke("--keep-permissions", script="uninstall.sh")
        for base in bases:
            self.assertFalse(list((self.home / base).iterdir()))

    def test_preserve_personal_exclusion_for_foreign_retired_name(self):
        self.write(".agents/skills/orchestration/SKILL.md", "Personal orchestration; unrelated tools.\n")
        exclusion = f"!{self.home}/.agents/skills/orchestration/**"
        self.write(".pi/agent/settings.json", json.dumps({"skills": [exclusion]}))
        self.invoke("--refresh-guidance")
        pi = json.loads((self.home / ".pi/agent/settings.json").read_text())
        self.assertIn(exclusion, pi["skills"])
        self.invoke("--keep-permissions", script="uninstall.sh")
        pi = json.loads((self.home / ".pi/agent/settings.json").read_text())
        self.assertIn(exclusion, pi["skills"])

    def test_pi_upgrade_replaces_only_the_old_installer_block(self):
        names = [
            "analyze-sessions", "code-review", "codebase-design", "diagnosing-bugs",
            "domain-modeling", "grill-me", "grill-with-docs", "grilling", "implement",
            "model-routing", "pdf-reader", "tdd", "to-spec", "web-debug", "youtube-transcript",
        ]
        base = self.home / ".agents/skills"
        previous = [str(REPO / "skills"), *(f"!{base}/{name}/**" for name in names)]
        previous.extend(f"!{base}/{name}/**" for name in [
            "orca-*", "orchestration", "computer-use", "linear-tickets",
        ])
        personal = f"!{base}/implement/**"
        settings = self.write(".pi/agent/settings.json", json.dumps({
            "skills": [personal, *previous, "/user/skills"],
        }))
        self.invoke("--refresh-guidance")
        installed = json.loads(settings.read_text())["skills"]
        self.assertEqual(installed[:2], [personal, "/user/skills"])
        self.assertEqual(installed.count(personal), 1)
        self.assertNotIn(f"!{base}/pdf-reader/**", installed)
        self.assertNotIn(f"!{base}/orchestration/**", installed)
        self.assertIn(f"!{base}/tdd/**", installed)
        self.invoke("--keep-permissions", script="uninstall.sh")
        self.assertEqual(json.loads(settings.read_text())["skills"], [personal, "/user/skills"])

    def test_preserve_unrelated_brace_exclusions(self):
        original = f"!{self.home}/.agents/skills/{{personal,private}}/**"
        self.write(".pi/agent/settings.json", json.dumps({"skills": [original]}))
        self.invoke("--refresh-guidance")
        self.invoke("--keep-permissions", script="uninstall.sh")
        pi = json.loads((self.home / ".pi/agent/settings.json").read_text())
        self.assertIn(original, pi["skills"])


if __name__ == "__main__":
    unittest.main()
