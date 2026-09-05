---
name: to-spec
description: "Explicitly turn agreed conversation context into a proportional repository specification, without starting a new interview or publishing tracker items."
disable-model-invocation: true
---

# Write a specification

Synthesize the agreed problem, desired behavior, constraints, design decisions,
acceptance examples, and non-goals. Inspect relevant project facts when needed.
Reuse decisions already made; ask only about a material unresolved contradiction.

Follow the project's artifact location. Otherwise use
`sdlc/{YYYY-MM-DD}-{slug}/spec.md` for a feature that needs a durable spec, reusing
its existing initiative folder. This command does not require intent.md or plan.md
unless the project or user selected that staged process.

Scale the document to the change. Include concrete interfaces, paths, or examples
when they clarify implementation. Avoid boilerplate story inventories and repeated
general testing advice. State how the intended behavior will be verified.

Write the local artifact and report the path and unresolved decisions. Do not
publish, label tracker issues, start implementation, or require tracker setup.
