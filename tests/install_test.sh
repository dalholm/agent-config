#!/usr/bin/env bash
set -euo pipefail

test_home="$(mktemp -d)"
trap 'rm -rf "$test_home"' EXIT
mkdir -p "$test_home/.config/opencode"
printf '{}\n' > "$test_home/.config/opencode/opencode.jsonc"
output="$(HOME="$test_home" ./install.sh --dry-run --no-bootstrap)"

grep -Fq "(permission profile: safe)" <<<"$output" || {
  echo "install.sh does not default to the safe permission profile" >&2
  exit 1
}

grep -Fq "approval_policy=on-request, sandbox_mode=workspace-write" <<<"$output" || {
  echo "the default Codex profile is not sandboxed and user-gated" >&2
  exit 1
}

grep -Fq "$test_home/.pi/agent/node_modules" <<<"$output" || {
  echo "install.sh does not link Pi extension dependencies into ~/.pi/agent" >&2
  exit 1
}

for skill in complexity-router analyze-sessions grill-me implement model-routing pdf-reader youtube-transcript; do
  if grep -Fq "/skills/$skill ->" <<<"$output"; then
    echo "install.sh still links $skill as a shared skill" >&2
    exit 1
  fi
done

for agent in verifier researcher simplifier; do
  grep -Fq "$test_home/.claude/agents/$agent.md" <<<"$output" || {
    echo "install.sh does not link the $agent subagent into ~/.claude/agents" >&2
    exit 1
  }
done

active_skills=(
  tdd
  diagnosing-bugs
  codebase-design
  code-review
  grilling
  domain-modeling
  grill-with-docs
  orchestrator-flow
  t3-project
  to-spec
  web-debug
)
for skill in "${active_skills[@]}"; do
  test -f "$PWD/skills/$skill/SKILL.md" || {
    echo "repository does not own the active $skill skill" >&2
    exit 1
  }
  grep -Fq "$test_home/.claude/skills/$skill" <<<"$output" || {
    echo "install.sh does not link $skill into Claude skills" >&2
    exit 1
  }
  grep -Fq "$test_home/.gemini/config/skills/$skill" <<<"$output" || {
    echo "install.sh does not link $skill into Antigravity/T3 skills" >&2
    exit 1
  }
done

test -f "$PWD/deprecated/skills/tdd/SKILL.md" || {
  echo "deprecated skill catalog is missing its reference material" >&2
  exit 1
}

if grep -Fq "merge UserPromptSubmit hook" <<<"$output"; then
  echo "install.sh still injects the workflow router into every prompt" >&2
  exit 1
fi

grep -Fq "$test_home/.config/agent-config/model-routing.json" <<<"$output" || {
  echo "install.sh does not expose the shared model-routing registry" >&2
  exit 1
}

grep -Fq "$test_home/.local/bin/agent-model-route" <<<"$output" || {
  echo "install.sh does not expose the model-routing command" >&2
  exit 1
}

grep -Fq "$test_home/.local/bin/orchestrator-metrics" <<<"$output" || {
  echo "install.sh does not expose the orchestrator-metrics command" >&2
  exit 1
}

grep -Fq "$test_home/.config/agent-config/safety-policy.json" <<<"$output" || {
  echo "install.sh does not expose the canonical safety policy" >&2
  exit 1
}

grep -Fq "$test_home/.local/bin/agent-safety" <<<"$output" || {
  echo "install.sh does not expose the safety authority command" >&2
  exit 1
}

grep -Fq "$test_home/.config/opencode/AGENTS.md" <<<"$output" || {
  echo "install.sh does not expose shared instructions to OpenCode" >&2
  exit 1
}

# OpenCode auto-scans ~/.claude/skills, so the router only resolves there as long as
# Claude Code happens to be installed. The shared instructions apply to OpenCode too,
# so the skills they reference must be registered on OpenCode's own terms.
grep -Fq "$PWD/skills in skills.paths" <<<"$output" || {
  echo "install.sh does not register shared skills with OpenCode" >&2
  exit 1
}

grep -Fq "$PWD/hooks/deny-dangerous.sh" <<<"$output" || {
  echo "install.sh does not install the catastrophic command guard" >&2
  exit 1
}

grep -Fq 'scripts/agent-safety.mjs" profile' ./install.sh || {
  echo "install.sh does not resolve permissions through the safety authority" >&2
  exit 1
}

if grep -Eq 'CODEX_(APPROVAL|SANDBOX)="(never|on-request|workspace-write|danger-full-access)"' ./install.sh; then
  echo "install.sh still contains an independent Codex permission policy" >&2
  exit 1
fi

# The global policy points to installed conditional references, not a per-task router.
test -f docs/workflows/model-routing.md
test -f docs/workflows/governed-development.md
if grep -Fq 'skills/complexity-router/SKILL.md' AGENTS.md; then
  echo "global instructions still require the retired router" >&2
  exit 1
fi
