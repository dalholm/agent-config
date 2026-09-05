---
name: diagnosing-bugs
description: "Investigate difficult, intermittent, or performance bugs through reproduction and evidence-led diagnosis. Use for unclear causes or failed fixes; a simple known fix does not need this full loop."
---

# Diagnose a difficult bug

Establish the exact symptom and affected environment. Read the relevant code,
logs, and history to construct a useful reproduction; inspection is part of
finding a testable explanation.

Prefer a failing behavior test or a short repeatable command through the actual
failure path. Alternatives include an HTTP fixture, browser interaction, trace
replay, or a minimal harness. For timing bugs, record reproduction frequency;
for performance, measure a baseline and compare the same workload after the fix.

Use the evidence to rank plausible causes. Test the most discriminating prediction
first, changing one relevant variable at a time. Minimize the reproduction enough
to distinguish causes; do not chase perfect minimization or invent a fixed number
of hypotheses. Avoid repeating failed probes without new evidence.

Write a regression test before changing behavior, apply the fix, and rerun both
the regression and the original symptom. Remove temporary instrumentation and
report the causal evidence. Keep useful disposable fixtures isolated from source.

If reproduction needs unavailable access, state the gap and continue safe
inspection that can narrow it. Ask for the specific missing input when needed;
do not claim a proven fix without observing the behavior. Read-only diagnosis
never authorizes changing services, configuration, or production instrumentation.
Redact credentials and auth-bearing captured data before reporting or saving it.
