---
name: web-debug
description: Reproduce and diagnose a frontend failure or verify a user flow in a browser when requested. Use for runtime behavior such as sign-in loops, stale views, failed requests or unresponsive forms.
---

# Verify a browser flow

Identify the affected environment, the user's starting state and the observable
success condition. Keep diagnosis separate from authorization to change code,
submit data or use a live account.

## Choose a browser

- In T3 Code, use the shared browser for requested browser work. Check
  `preview_status` first. Use the relevant existing tab or `preview_open` if
  needed. Prefer references from `preview_snapshot` for `preview_act`. Wait
  for a specific result. Leave the user's tabs open. Follow the session's rules
  for switching browsers and closing tabs you opened.
- Elsewhere, use the available browser tools or the project's browser tests.
  Check which observations the tools support. Session storage and authentication
  may differ between tabs, runners and environments.
- If the live page is unavailable, exercise the closest accessible path and
  report which part of the original flow remains unverified.

## Find the first divergence

Reproduce the user's steps before resetting state. Compare what the page shows
with the first relevant event, request and response. Use the smallest useful
observation for each hypothesis.

- For a **sign-in loop**, check the redirect chain, session presence and first
  authenticated request. A successful login response alone does not establish
  that the next page has a valid session.
- For an **unresponsive form**, check the control's accessible state, validation and
  whether a submission fired. If it did, compare the response to the resulting UI.
- For a **stale or blank view**, look for an exception, failed resource or response
  displayed under the wrong route or identity. Compare navigation to a fresh load
  before clearing caches.

Record status codes, sanitized paths and relevant state transitions. Keep
credentials, cookies, token values, private payloads and full storage dumps
out of the report and saved evidence.

For an authorized fix, repeat the original path and check the visible result.
Verify persistence after navigation or reload when it matters. Distinguish the
local test result from behavior observed on the target deployment.
