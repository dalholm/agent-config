# Configuration evaluations

Run `./evals/run.sh` after changes to guidance, skills, hooks, or registries.
Deterministic tests validate scoped routing and safety invariants. Installer and
loader behavior is tested separately under tests/.

`scenarios/` contains realistic prompts and acceptance rubrics. Evaluate them in
fresh isolated contexts using the revised AGENTS.md and relevant installed skills.
Capture actual model/harness, output, tool calls, produced artifacts, and limitations.
Do not substitute hard-coded sample output or regex matches of policy text for a
behavioral evaluation. Compare both task outcome and unwanted process overhead.

Optional `test_llm_judged.py` judges a real captured review report provided through
AGENT_REVIEW_REPORT. It is skipped without a capture or configured judge. It tests
report quality only, not whether a review found every defect.
