/** All model-facing strings for the subagents tools. */

/** Describes subagent_spawn, including harnesses and the fixed concurrency cap. */
export const SUBAGENT_SPAWN_TOOL_DESCRIPTION =
  "Spawn a background subagent: a fully autonomous, headless agent with its own context window and the selected harness's normal host permissions. Choose its harness, logical role, and tier; Orca or the calling orchestrator owns automatic worker selection. The registry routes routine work to the local Qwen daily driver and deep work to the approved OpenRouter frontier models. Reviewer routes require review_of_harness, plus review_of_provider_family for hybrid or inherited authors, and must use the configured independent frontier provider. Reviewer model and reasoning overrides are rejected. Fire-and-forget: this returns immediately with an id. The subagent's final output is queued back to you as a message when it settles, or collect it explicitly with subagent_wait. Children cannot orchestrate more agents/workflows or ask the user, and cannot see this conversation, so the prompt must be self-contained. Only use trusted working directories. Max 4 subagents can be running at once across all harnesses.";

/** Adds background subagent delegation to the parent model's available-tools prompt. */
export const SUBAGENT_SPAWN_PROMPT_SNIPPET =
  "Spawn a background subagent on a chosen harness (pi, Claude Code, or Codex; own context, normal tools) for a self-contained task";

/** Guides the parent model to delegate standalone tasks and avoid unnecessary blocking waits. */
export const SUBAGENT_SPAWN_PROMPT_GUIDELINES = [
  "Use subagent_spawn to delegate self-contained tasks that can run in the background; give it a complete, standalone prompt.",
  "Supply the harness selected by the caller or Orca. The automatic routes use the Pi harness: local Qwen for scout/fast and coder up to standard, the approved OpenRouter frontier models for deep work; explicit user choices and capability or risk constraints may override them.",
  "For every reviewer route, pass review_of_harness. Also pass the resolved review_of_provider_family when the author ran through Pi or another hybrid/inherited harness. Never select the author provider family; the routing boundary enforces independent-provider review.",
  "Assign every child an explicit logical role and tier; only pass model or reasoning_effort for an explicit override.",
  "After subagent_spawn, keep working; results arrive automatically. Only call subagent_wait when you cannot proceed without the result.",
];

/** Model-facing schema descriptions for subagent_spawn task and execution options. */
export const SUBAGENT_SPAWN_PARAMETER_DESCRIPTIONS = {
  prompt:
    "Task prompt for the subagent. Must be self-contained: include all needed context, file paths, and what to report back.",
  name: "Short human-readable name for this subagent, shown in listings and the UI",
  harness:
    'Harness selected by the caller or Orca: "pi", "claude", or "codex".',
  role: "Logical work role for this child: generalist, scout, researcher, coder, designer, reviewer, or orchestrator.",
  tier: "Capacity tier for this child: fast for routine low-risk work, standard for normal work, or deep for difficult/high-risk work and final review.",
  workingDir:
    "Trusted working directory for the autonomous child (default: current working directory)",
  model:
    'Explicit model override, interpreted by the chosen harness (pi: "provider/model-id" or model id; claude: model alias like "sonnet"/"opus"; codex: model slug). Omit to use the role/tier registry binding; Pi inherits only when that role/tier has no local binding.',
  reasoningEffort:
    "Explicit reasoning override on the shared scale. Omit to use the role/tier registry binding; Pi inherits only when that role/tier has no configured reasoning.",
  reviewOfHarness:
    'Harness that authored the work being reviewed: "pi", "claude", or "codex". Required for reviewer routes and rejected for other roles.',
  reviewOfProviderFamily:
    'Resolved provider family that authored the work, such as "local", "moonshot", or "zai". Required when review_of_harness is hybrid or inherited; rejected for other roles.',
};

/** Builds the subagent_spawn result that tells the parent model how to continue or inspect the child. */
export function buildSubagentSpawnResult(options: {
  id: string;
  title: string;
  harness: string;
  role: string;
  tier: string;
  strategy: string;
  modelLabel: string;
  cwd: string;
}) {
  return (
    `Spawned subagent ${options.id} "${options.title}" (${options.role}/${options.tier} via ${options.strategy} -> ${options.harness}: ${options.modelLabel}, ${options.cwd}).\n` +
    `It runs in the background. Its result will be delivered to you when it finishes, ` +
    `or use subagent_wait(ids: ["${options.id}"]) to block for it, subagent_cancel to stop it, subagent_check to peek, subagent_list to see all.`
  );
}

/** Describes explicit blocking collection of one or more subagent results. */
export const SUBAGENT_WAIT_TOOL_DESCRIPTION =
  "Block until all listed subagents have settled, then return their final outputs. Prefer letting results arrive automatically; use this only when you need a result before continuing.";

/** Model-facing schema description for the subagent ids to await. */
export const SUBAGENT_WAIT_PARAMETER_DESCRIPTIONS = {
  ids: 'Subagent ids to wait for, e.g. ["sa-1", "sa-2"]',
};

/** Describes aborting running subagents while retaining their partial transcripts. */
export const SUBAGENT_CANCEL_TOOL_DESCRIPTION =
  "Cancel one or more running subagents. This aborts their active work but preserves their partial session transcripts on disk.";

/** Model-facing schema description for the subagent ids to cancel. */
export const SUBAGENT_CANCEL_PARAMETER_DESCRIPTIONS = {
  ids: 'Subagent ids to cancel, e.g. ["sa-1", "sa-2"]',
};

/** Describes nonblocking inspection of a subagent without consuming its result. */
export const SUBAGENT_CHECK_TOOL_DESCRIPTION =
  "Peek at a subagent's status and recent activity without blocking. Does not consume its result.";

/** Model-facing schema description for the subagent id to inspect. */
export const SUBAGENT_CHECK_PARAMETER_DESCRIPTIONS = {
  id: "Subagent id",
};

/** Describes listing all tracked running and settled subagents. */
export const SUBAGENT_LIST_TOOL_DESCRIPTION =
  "List all subagents (running and finished) with their harness and status.";

/** Builds the child completion/failure wrapper injected into the parent model's context. */
export function buildSubagentResultMessage(options: {
  id: string;
  title: string;
  status: "running" | "done" | "error";
  errorText?: string;
  output: string;
}) {
  const verb = options.status === "error" ? "failed" : "finished";
  let text = `Subagent ${options.id} "${options.title}" ${verb}.`;
  if (options.errorText) text += `\nError: ${options.errorText}`;
  text += `\n\n${options.output}`;
  return text;
}
