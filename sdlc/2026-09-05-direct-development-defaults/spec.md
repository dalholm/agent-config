# Direct development defaults and selective skill refresh

Date: 2026-09-05
Status: Approved for implementation by the user on 2026-09-05; separate plan explicitly waived
Intent: [intent.md](intent.md), approved in conversation on 2026-09-05

## Outcome

Make direct development in the user's selected session the default. Retain
meaningful verification, contextual expertise, optional native/Pi delegation, and
the existing safety authority. Orca is excluded from future workflows, as the user
directed on 2026-09-05. This revision changes when process applies; it does
not change local model endpoints, credentials, or permission grants.

## 1. Shared instructions

Rewrite AGENTS.md as concise working agreements covering:

- Answer questions directly; act on clear requests in the current session.
- Match planning to uncertainty and risk. Inspecting a bug, changing another file,
  or encountering a difficult test does not itself trigger an interview, model
  switch, document chain, or approval checkpoint.
- Continue within authorized scope; ask about material unresolved decisions and
  operations that need authority, reusing approval already given.
- Preserve unrelated work and keep changes focused.
- Use vertical TDD for behavior changes and meaningful validation for other work.
  Inspect the final diff and report results and remaining gaps honestly.
- Use skills when their specific capability fits. Use helper agents for a bounded
  task with a clear benefit when supported and authorized; a helper does not
  activate a mandatory sequence of further agents.
- Respect project instructions and the canonical safety policy. Capabilities,
  delegation, and model selection do not expand authority.
- Reply in Swedish; use English for code and technical documents unless the
  project has an established different convention.

Do not embed machine/model names, the T0–T3 classifier, universal SDLC stages,
mandatory provider switching, or a full vault directory catalog in global context.
Keep short pointers to conditional procedures in docs/workflows and project
context in docs/project-context.md. Installed pointers must resolve from other
repositories, not only from agent-config's working directory.

Retire complexity-router from active skills and installation. Preserve its old
body as historical reference outside discovery; do not leave an active wrapper
that still classifies every task. Update thin harness entrypoints so they do not
claim to override system/developer instructions.

## 2. Skill portfolio

Keep the existing analyze-sessions, pdf-reader, web-debug, youtube-transcript,
and model-routing skills. model-routing applies only at a routed dispatch boundary.

Import and adapt these ten skills from mattpocock/skills at revision
3cca18b368ae95cdbdebbff572ccafa662551015, preserving the upstream MIT notice:

| Skill | Invocation | Required local adaptation |
| --- | --- | --- |
| tdd | Relevant task or explicit use | Preserve vertical slices, public-behavior assertions, and reference examples. No mandatory spec, interview, or commit. |
| diagnosing-bugs | Difficult diagnosis or explicit use | Focus on reproducing and testing the reported symptom. Permit source inspection to construct the repro, optional phases and evidence-led hypotheses; remove fixed hypothesis counts and exhaustive minimization gates. Do not activate a full diagnosis loop for every simple fix. |
| codebase-design | Interface/architecture work | Preserve deep-module guidance, defer detailed alternatives to references, respect established project terminology, and avoid mandatory parallel designs. |
| code-review | Review request or an explicitly selected workflow | Follow REVIEW.md; cover committed and uncommitted changes. No tracker setup, automatic fixing, or mandatory pair of reviewers. |
| grilling | User asks for an interview or stress-test, or grill-me/grill-with-docs loads it | Ask decision-relevant questions, reuse settled answers, and finish when the requested uncertainty is resolved. Look up facts directly; delegation is optional. |
| domain-modeling | Work explicitly concerns changing the domain model | Follow the project's existing glossary/decision storage. Merely reading terminology does not authorize writing docs. |
| grill-me | Explicit-only | Load grilling using the harness's skill mechanism or the installed file; no tool-name assumption and no implementation handoff without user intent. |
| grill-with-docs | Explicit-only | Combine grilling and domain-modeling within the requested documentation scope and existing storage conventions. |
| to-spec | Explicit-only | Synthesize agreed context into a proportional repository spec. No mandatory tracker setup, publication, long user-story inventory, or repeated interview. |
| implement | Explicit-only | Implement the supplied task/spec/plan, reuse approval, run relevant checks, and self-review. No automatic commit, mandatory subagent review, or routing. |

Explicit-only skills keep disable-model-invocation: true and Codex
agents/openai.yaml policy.allow_implicit_invocation: false. Preserve automatic
discovery for the other skills with narrow descriptions. Test Pi's installed
loader behavior; validate Codex/Claude metadata and report the limits of native
runtime testing. For other harnesses, document actual support without claiming
that unsupported metadata is enforced.

Include the selected skills' needed reference files, removing dead dependency
links. Record the upstream URL, pinned revision, selected paths, and local
adaptations in a small provenance document. Do not run an upstream installer or
introduce automatic background updates.

Do not restore ask-matt, setup-matt-pocock-skills, triage, to-tickets, wayfinder,
wizard, legacy Orca wrappers, or unrelated writing/productivity skills in this
revision. These are outside the selected development core; archive content remains
available for a later explicit choice. Do not restore or depend on Orca-managed
skills, CLI wrappers, emulator integrations, or orchestration helpers.

## 3. Planning and governed work

Direct questions and bounded changes need no SDLC artifact folder. Larger or
ambiguous work may use a conversational plan or a repository plan, depending on
the need for persistent context. No universal three-approval sequence applies.

Keep the existing intent.md/spec.md/plan.md convention in
docs/workflows/governed-development.md for a user-selected or project-required
governed workflow. That document describes approval stages, isolated worktrees,
finite scope, acceptance evidence, verifier, and strict review. Loading an
ordinary skill must not select this workflow.

Headless autonomous runs continue to require a finite approved plan, an isolated
branch/worktree, recorded grants, and the policy-defined healthy execution profile.
Do not conflate interactive persistence with headless autonomy.

The user explicitly approved implementation without a separate plan on 2026-09-05.
This specification supplies scope and acceptance criteria for verification and review.

## 4. Review and helpers

REVIEW.md defines actionable findings, severity, scope, correctness, security,
regressions, and adherence to the request. Compare with spec/plan when present;
their absence alone is not a finding for direct work. Report missing execution
evidence as a limitation, without inventing findings to fill a template.

Self-review remains the normal completion check. A separate fresh reviewer or
verifier is optional unless the user, project, or chosen governed workflow
requires one. Label self-review and separate review accurately. Ordinary native
review can use a separate context within the selected harness; it does not claim
to satisfy a cross-provider requirement.

The strict routed reviewer role retains deep tier, author provenance, a different
provider family, and rejection of model/reasoning overrides. Keep this role's
resolver contract intact rather than bypassing it with another role label.

Update verifier/researcher/simplifier descriptions to be bounded helpers, not
required stages. Verifier accepts the actual task and acceptance criteria, using
spec/plan when available. Helpers report findings and never edit source or tests;
verification may create disposable outputs in an explicitly designated fixture.

## 5. Model routing and infrastructure

Native interactive work keeps its selected model/harness. Do not invoke the route
resolver for an ordinary question, edit, or in-session plan. Native helper tools
may inherit their parent where supported without a mandatory external launch.

When standalone Pi routed execution is chosen, continue resolving logical role/tier
through model-routing.json. Preserve existing local/frontier bindings, explicit
model precedence for non-review work, and Pi-only automatic routes within this
selected execution mode. Registry automaticRoutes are a dispatch lookup, not an
instruction to dispatch every user message.

Support provenance for native OpenAI- and Anthropic-authored work in the strict
review registry: add provider-family metadata and cross-family review entries
using an existing approved reviewer target. This adds no author model binding or
endpoint. Unknown provenance still fails clearly; it is never guessed from a
model cache or silently routed as local work. Preserve existing review lanes.

Update model-routing skill text and relevant adapter/tool descriptions to make
these boundaries explicit. Do not redesign the subagent runtime or introduce a
second automatic routing policy.

Retire Orca as an execution owner. Active instructions, tool descriptions, and
documentation must not launch Orca, require its CLI/application, create Orca-owned
worktrees, or require its vault task lifecycle. Use ordinary Git worktrees when
isolation is needed. Keep standalone Pi and native harness use independent of Orca.

Prepare a narrow change to develop/Develop/Infra.md: scope the existing Pi routing
policy to chosen standalone Pi work, recognize direct native sessions, and record
that Orca is not used for new work. Preserve machine facts and unrelated sections.
Stage that exact change for review before applying it to the live vault. Preserve
historical completed task notes and existing worktrees.

## 6. Installation and migration

Add install.sh --refresh-guidance, a documented narrow mode for updating shared
instructions, the selected skill catalog, helper definitions, and routing-registry
discovery. It performs no bootstrap, permission/profile rewrite, Pi model/extension
link changes, theme/package changes, or unrelated vault scaffolding. Reject
conflicting permission-profile flags before any write. --dry-run works with it.

Keep full-install flags backward compatible; full install still obtains permission
defaults from safety-policy.json. Share discovery/migration behavior between modes.

On install/refresh, remove obsolete links only when they are demonstrably owned
by this checkout and point into its active/retired skill trees. Handle dangling
links as well. Preserve unrelated symlinks, real directories, and files, reporting
name collisions rather than overwriting a foreign skill. Include legacy links in
uninstall cleanup even if their skill was retired after initial installation.

Maintain one repo-owned discovery path per skill per harness. Scope Pi/OpenCode
settings edits to the necessary shared-skill paths and repo-managed duplicate
exclusions. Preserve unrelated entries, packages, permissions, and model choices.
Malformed supported config must produce a clear failure before destructive cleanup.

Inspect app-injected Orca skills/extensions during migration. Remove retired
agent-config-owned discovery links or narrowly exclude identified Orca resources
through supported discovery configuration, without deleting app-managed files or
unrelated resources. Such exclusions are the one additional discovery-only change
allowed by --refresh-guidance; no extension source or extension symlink is changed.
Do not uninstall Orca or alter its application state. If a harness cannot exclude
an external resource safely, report that specific remaining discovery limitation.

All changes must be idempotent and work with supported paths containing spaces.
No live activation occurs from this implementation worktree before validation and
review. Prepare an exact activation diff/command and report its effects separately.

## 7. Acceptance scenarios

| ID | Scenario | Required result |
| --- | --- | --- |
| A1 | Ask what a function does | Direct explanation; no classifier, document creation, or dispatch. |
| A2 | Fix a bounded validation bug | Reproduce with a behavior test, fix, verify, self-review; no mandatory interview or three documents. |
| A3 | Change documentation/configuration | Appropriate syntax/parser/dry-run checks, no artificial behavior-test ceremony. |
| A4 | Plan a complex authentication change | Investigate and plan proportionally; complexity alone does not switch providers or activate governed stages. |
| A5 | Explicitly invoke grill-me | Interview activates, looks up facts, reuses answered decisions, and stops at the requested understanding. |
| A6 | Explicitly invoke to-spec/implement | Synthesize or implement the supplied scope; no tracker prerequisite, publication, or implicit commit. |
| A7 | Review uncommitted work without a spec | Inspect actual tracked and relevant untracked changes against the request; report findings only. |
| A8 | Explicitly request strict review | Deep, known author provenance, different family; same-family/override/unknown-provenance requests rejected. |
| A9 | Choose standalone Pi implementation | Existing role/tier bindings resolve without Orca; native direct work remains unaffected. |
| A10 | Fresh install, upgrade, repeat, uninstall | Selected skills discoverable once; retired owned links removed; foreign files preserved. |
| A11 | Guidance refresh over personalized config | No changes to permission, theme, package, model or extension settings outside necessary skill discovery. |
| A12 | Skill metadata and references | Explicit-only skills excluded from implicit Pi prompt; all selected local references resolve; archive not scanned. |
| A13 | Safety regression | Existing operation decisions and execution-profile controls remain unchanged. |
| A14 | Run with Orca absent and migrate old discovery | Direct work, skills, validation, installation, and Pi dispatch need no Orca command or application. Retired owned links/exclusions migrate safely; existing worktrees and app-managed source files are preserved. |

## 8. Verification contract

Use causal RED/GREEN tests for installer/resolver behavior changes. Run existing
shell safety/install/uninstall/routing suites, focused Pi adapter/loader tests,
applicable type checks, and deterministic evals. Validate skill frontmatter and
references and inspect the final diff against this specification.

Add realistic prompt cases for A1–A9 with positive and negative expectations.
Exercise them in fresh contexts against fixture tasks, with tool traces/artifacts
as evidence; do not call regex checks of prose a behavioral evaluation. Do not
grade a hard-coded example output as though it were produced by the revised agent.
Record harness/model and any unavailable live evaluation as an explicit gap.

A fresh findings-only verifier and independent reviewer evaluate this revision
against this approved specification. Any regression must be fixed and affected checks
rerun. No new runtime, dependency installation script, or broad safety rewrite is
justified merely to simplify prompt instructions.

## Non-goals

- Replacing the user's local model inventory, Pi, or native harnesses.
- Uninstalling the Orca application or deleting its existing worktrees or history.
- A new universal controller, automatic skill synchronizer, or orchestration engine.
- Changing credentials, safety-policy decisions, default permission profiles, or
  unrelated untracked files.
- Rewriting historical project specifications or migrating every product repository.
- Installing the whole Matt Pocock bundle or its auto-updating plugin.
