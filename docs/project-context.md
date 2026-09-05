# Project context and durable knowledge

Read the current project's instructions and relevant documents before guessing
about its conventions. Search historical context only when the task needs it.

- Stable personal defaults: AGENTS.md.
- Reusable procedures: skills with narrow triggers.
- Provider/model bindings: model-routing.json.
- Product feature artifacts: that repository's sdlc/ directory when needed.
- Durable cross-feature decisions: the existing Obsidian project notes.

The personal vault is under
`~/Library/Mobile Documents/iCloud~md~obsidian/Documents/dalholm/`.
Historical specs are in `Projects/{project}/specs/`; do not create a duplicate
there when the current artifact belongs in the product repository.

The develop vault is under
`~/Library/Mobile Documents/iCloud~md~obsidian/Documents/develop/`.
`Develop/Infra.md` describes infrastructure and standalone Pi routes. Historical
`Projects/{project}/planned|tasks|done` notes remain useful context, but they are
not a required lifecycle for new native-session work. Use a project's actual
tracker convention; do not create tracker items merely to edit code.

Use a title, date, and relevant [[wikilinks]] for Obsidian notes. Preserve historical
records and unrelated infrastructure details when updating a current decision.
