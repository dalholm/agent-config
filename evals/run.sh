#!/usr/bin/env bash
# Run the eval suite. Deterministic principle evals always run; LLM-judged evals
# are skipped automatically when DeepEval or a judge model is unavailable.
#
# Bootstraps a local venv under evals/.venv on first run (pytest only). Install
# the full requirements into it for the DeepEval-judged cases:
#   evals/.venv/bin/pip install -r evals/requirements.txt
set -euo pipefail

repo="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
venv="$repo/evals/.venv"

if [ ! -x "$venv/bin/python" ]; then
  python3 -m venv "$venv"
  "$venv/bin/pip" -q install pytest
fi

exec "$venv/bin/python" -m pytest "$repo/evals" -q "$@"
