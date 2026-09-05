---
name: domain-modeling
description: "Clarify or change a project domain model, glossary, or durable domain decision. Reading existing terminology for another task does not activate documentation writes."
---

# Model the domain

Find the project's existing domain vocabulary and decision records. Follow that
storage convention, including an established Obsidian location. Do not create a
parallel CONTEXT.md or ADR tree just because this skill includes example formats.

When the task includes changing the model, clarify ambiguous terms, distinguish
concepts with different behavior, and test relationships against concrete domain
scenarios. Compare assumptions with code and surface discrepancies without silently
changing accepted terminology.

Record agreed terms within the authorized documentation scope. When no convention
exists and local documentation is requested, [CONTEXT-FORMAT.md](CONTEXT-FORMAT.md)
provides a concise glossary format. For a durable, non-obvious tradeoff, use
[ADR-FORMAT.md](ADR-FORMAT.md). Create records only when there is a decision worth
preserving. A casual mention of a term is not permission to write project docs.
