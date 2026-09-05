---
name: codebase-design
description: "Design or improve module interfaces and boundaries for architectural changes, testability, or reduced coupling. Use for actual interface/design work, not every code edit."
---

# Design deep modules

Aim for substantial behavior behind a small understandable interface. Evaluate the
cost to callers, where knowledge is duplicated, where changes concentrate, and how
the boundary can be tested. Respect the project's vocabulary and existing idioms.

Useful terms: a module encapsulates behavior; its interface includes signatures,
invariants, ordering, errors, and configuration; a seam is a boundary for separating
or testing behavior; an adapter translates an external dependency at that boundary.
These terms explain a design, not a requirement to rename existing services or APIs.

Prefer existing boundaries. Add abstraction when it hides real complexity or
separates meaningful responsibilities, not merely to create layers. Consider error
handling and observability as part of the interface.

For a proposed consolidation, read [DEEPENING.md](DEEPENING.md). When alternatives
would clarify an unresolved tradeoff, read [DESIGN-IT-TWICE.md](DESIGN-IT-TWICE.md).
Neither reference activates implementation, a formal spec, or parallel agents.
