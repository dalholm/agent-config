# Evals

Principle-based evals for the agent configuration, following the AI-native SDLC
playbook: few, strong, reusable evals that encode principles — not one eval per
feature. They regression-test the agent configuration (`AGENTS.md`, skills, hooks,
registries) the way unit tests regression-test code.

Rules:

- Run the suite whenever `AGENTS.md`, a skill, a hook, or a registry changes, and
  gate that change on the evals passing.
- When a review or incident surfaces the same class of mistake a second time, add a
  permanent eval for it here alongside the correction to the configuration
  (`AGENTS.md` §2).
- Prefer a deterministic eval when the principle can be checked mechanically; use a
  DeepEval LLM metric (G-Eval) only when judging quality genuinely needs a model.

## Layout

- `test_routing_principles.py` — deterministic principle evals against
  `model-routing.json` and `safety-policy.json`. No API key needed.
- `test_llm_judged.py` — DeepEval G-Eval cases that judge agent output quality.
  Skipped automatically unless a judge model is configured.
- `run.sh` — runs the whole suite.

## Running

```bash
./evals/run.sh
```

The deterministic evals always run. To enable the LLM-judged evals, install the
dependencies and configure a judge model for DeepEval (for example
`OPENAI_API_KEY`, or a custom model per DeepEval's docs):

```bash
python3 -m pip install -r evals/requirements.txt
```
