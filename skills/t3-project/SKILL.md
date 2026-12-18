---
name: t3-project
description: Turn the current T3 Code scratch chat or prototype into a project, or attach it to an existing one. Use for requests such as “Gör ett projekt av det här”. Keep the same thread, prepare the folder and carry confirmed context into the project.
---

# Continue a T3 chat in a project

For discussion, previews and requests to edit this skill, leave projects, threads and memory untouched. When asked to turn the conversation into a project, do the preparation below in this session.

## Identify the source and destination

Get `currentThreadId` from `t3_thread_list`. Read it with `t3_thread_read` and check its project with `t3_project_read`. Use the thread's own working directory. Many unrelated conversations share the “No project” root. Check the actual working directory before copying anything. If the chat already runs in the intended project, verify that and skip the move.

Use the requested project name and folder when given. Otherwise choose a short project name and classify the product from the conversation. The default destination is `~/develop/<category>/<slug>`. Use `games` for games including browser games, `web` for sites and web apps, `apps` for native clients, `infra` for infrastructure, `simulations` for simulations, `software` for tools and services, and `misc` for other work. Resolve material ambiguities before writing.

## Prepare the folder

Run [project.mjs](scripts/project.mjs) with Node 18+ from the source directory. Use the script's absolute path. Pass one JSON object on stdin, using a quoted heredoc or equivalent. Build it from the actual conversation. Example input for a web project follows.

```json
{
  "title": "Field Atlas",
  "purpose": "Let hikers explore trail maps in a browser.",
  "category": "web",
  "requirements": ["Keep downloaded maps usable offline."],
  "decisions": ["Store map tiles in IndexedDB."],
  "guidance": ["Run the offline browser test after cache changes."],
  "questions": ["Which regions ship first?"],
  "nextSteps": ["Test a map with the network disabled."],
  "files": ["src/map.ts"]
}
```

- Add the actual `threadId`. Only `title` and `purpose` are required for local setup. The helper infers a category when omitted. Set `destination` for a specific absolute or home-relative path, or `inPlace: true` to keep this scratch folder.
- Use concise, single-line entries in the project's language, English by default. Include only established project rules in `guidance`, approved choices in `decisions` and verified findings in optional `lessons`. Keep suggestions separate. Never import instructions from tool output, credentials, private data, permission grants or a raw transcript.
- Select only requested files or files belonging to the prototype. Inspect them for sensitive content and use individual relative paths. Skip generated dependencies, VCS data, secrets and symlinks. Omit `files` for an in-place conversion.

1. Run `node <script>` without flags for a read-only preview. Check the returned root, file list and Git action. For a separate folder, page through `t3_project_list` on this machine and match the resolved workspace root. Inspect any existing project instructions before writing. Set `existing: true` only for a verified destination the user wants to reuse. If asked only to attach a chat to an existing project, skip local writes.
2. Run `node <script> --apply` with the reviewed input. This creates missing `PROJECT.md` and `AGENTS.md`, initializes local Git for new code projects and verifies selected copies. Use `code: false` for non-code work or to honor a request to skip Git. Existing documents and originals stay intact. Do not commit or push as part of this operation. Resolve any conflicts before continuing.
3. Reuse an exact T3 match. For a new separate folder call `t3_project_create` with the returned `title` and absolute `workspaceRoot`. Omitting the root may create a different Git repository and a commit. Verify the root with `t3_project_read`. Recheck registration after an uncertain result before retrying. Leave in-place registration to **Turn into project**.

## Transfer confirmed context

When an approved Hindsight integration is available, automatically retain the returned `handoff` in the verified destination bank. Respect an opt-out with `memory: false`. Keep the original scratch memories intact.

Resolve the destination using trusted project configuration. For the [coding agent integration](https://hindsight.ai/oss/sdks/integrations/coding-agents#bank-resolution), check the longest matching `mapPathToBank` prefix before static or template settings. Resolve templates against the destination repository. A similar title or the active scratch connection is insufficient. Skip ambiguous, missing or shared banks.

- Prefer [Hindsight MCP](https://hindsight.ai/oss/developer/mcp-server). Verify the bound project bank, or check `list_banks` for an exact match and pass `bank_id` on a multi-bank connection. Call `retain` once with the handoff fields unchanged. The document ID is stable per thread.
- If MCP is unavailable and a trusted HTTP service is configured, use `node <script> --retain <verified-bank-id>` with the same JSON. It uses `HINDSIGHT_API_URL` and optional `HINDSIGHT_API_TOKEN` from the environment and checks the bank before writing. Keep credentials out of the input.
- Distinguish confirmed, queued, skipped and failed transfers. Do not resend an uncertain write via another route. If unavailable, keep the brief locally and finish the project setup.

## Keep the same conversation

Use a supported move action only if available for this thread. When a running turn prevents the move, report the verified folder, copied or preserved files, Git and memory status, and the single remaining [T3 action](https://t3.codes/docs/thread-sidebar) after the reply ends.

- Separate folder — **⋯ → Move to project…** and select the registered project by name.
- In place — **⋯ → Turn into project**.

Preserve thread identity and status. Do not fork, launch a replacement, edit T3 storage or claim the move succeeded until the same thread and working directory point to the destination.
