#!/usr/bin/env bash
set -euo pipefail

repo="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

node --input-type=module -e '
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";

const repo = process.argv[1];
const routing = await import(pathToFileURL(`${repo}/scripts/model-routing.mjs`));
const registry = routing.modelRoutingRegistry;

// Daily driver: routine Pi work binds the local qwen36 worker.
for (const [role, tier] of [["scout", "fast"], ["coder", "fast"], ["coder", "standard"]]) {
  const route = routing.resolveModelRoute(registry, { harness: "pi", role, tier });
  assert.equal(route.provider, "qwen36");
  assert.equal(route.model, "qwen3.6-35b");
}

// Deep work escalates to the approved OpenRouter frontier models.
const deepCoder = routing.resolveModelRoute(registry, {
  harness: "pi",
  role: "coder",
  tier: "deep",
});
assert.equal(deepCoder.provider, "moonshot");
assert.equal(deepCoder.model, "moonshotai/kimi-k3");
const deepResearcher = routing.resolveModelRoute(registry, {
  harness: "pi",
  role: "researcher",
  tier: "deep",
});
assert.equal(deepResearcher.provider, "zai");

// Automatic dispatch resolves through the Pi harness.
const fastScout = routing.resolveDispatchRoute(registry, {
  role: "scout",
  tier: "fast",
});
assert.equal(fastScout.harness, "pi");
assert.equal(fastScout.provider, "qwen36");
assert.equal(fastScout.selection, "automatic");

// Independent review crosses provider families: Kimi and GLM review each
// other, and either reviews local Qwen work.
const expectations = [
  ["local", "moonshot", "moonshotai/kimi-k3"],
  ["moonshot", "zai", "z-ai/glm-5.3"],
  ["zai", "moonshot", "moonshotai/kimi-k3"],
];
for (const [family, provider, model] of expectations) {
  const review = routing.resolveDispatchRoute(registry, {
    role: "reviewer",
    tier: "deep",
    reviewOfHarness: "pi",
    reviewOfProviderFamily: family,
  });
  assert.equal(review.harness, "pi");
  assert.equal(review.provider, provider);
  assert.equal(review.model, model);
  assert.equal(review.selection, "independent-review");
  assert.notEqual(review.providerFamily, family);
}
assert.throws(
  () => routing.resolveDispatchRoute(registry, {
    role: "reviewer",
    tier: "deep",
    reviewOfHarness: "pi",
  }),
  /reviewOfProviderFamily.*required/i,
);
assert.throws(
  () => routing.resolveDispatchRoute(registry, {
    role: "reviewer",
    tier: "fast",
    reviewOfHarness: "pi",
    reviewOfProviderFamily: "local",
  }),
  /reviewer.*deep/i,
);
assert.throws(
  () => routing.resolveDispatchRoute(registry, {
    role: "reviewer",
    tier: "deep",
  }),
  /reviewOfHarness.*required/,
);

// Native sessions keep their model; strict reviews use known author provenance.
for (const [harness, family] of [["codex", "openai"], ["claude", "anthropic"]]) {
  const native = routing.resolveModelRoute(registry, {harness, role: "coder", tier: "deep"});
  assert.equal(native.strategy, "inherit");
  assert.equal(native.model, undefined);
  const review = routing.resolveDispatchRoute(registry, {
    role: "reviewer", tier: "deep", reviewOfHarness: harness, reviewOfProviderFamily: family,
  });
  assert.equal(review.provider, "moonshot");
  assert.notEqual(review.providerFamily, family);
}
assert.throws(() => routing.resolveDispatchRoute(registry, {
  role: "reviewer", tier: "deep", reviewOfHarness: "codex", reviewOfProviderFamily: "unknown-vendor",
}), /unknown reviewOfProviderFamily/);

// Registry validation guards.
assert.throws(
  () => routing.validateModelRoutingRegistry({ schemaVersion: 2 }),
  /defaultRoute/,
);
const malformed = structuredClone(registry);
malformed.harnesses.pi.roleOverrides.coder.fast.reasoning = "limitless";
assert.throws(
  () => routing.validateModelRoutingRegistry(malformed),
  /unsupported reasoning effort "limitless"/,
);
const unsafeInherit = structuredClone(registry);
unsafeInherit.harnesses.pi.strategy = "inherit";
assert.throws(
  () => routing.validateModelRoutingRegistry(unsafeInherit),
  /inherit.*must not define explicit bindings/,
);

// Hybrid bindings below deep must stay local.
const unsafeHybrid = structuredClone(registry);
unsafeHybrid.harnesses.pi.roleOverrides.scout.fast = {
  provider: "zai",
  model: "z-ai/glm-5.3",
};
assert.throws(
  () => routing.validateModelRoutingRegistry(unsafeHybrid),
  /hybrid.*local provider/i,
);
const remoteMid = structuredClone(registry);
remoteMid.harnesses.pi.roleOverrides.coder.standard = {
  provider: "moonshot",
  model: "moonshotai/kimi-k3",
};
assert.throws(
  () => routing.validateModelRoutingRegistry(remoteMid),
  /hybrid.*local provider/i,
);

// The review map must stay cross-family and frontier-backed.
const selfReview = structuredClone(registry);
selfReview.dispatch.independentReview.byAuthorProviderFamily.moonshot = {
  harness: "pi",
  provider: "moonshot",
  model: "moonshotai/kimi-k3",
};
assert.throws(
  () => routing.validateModelRoutingRegistry(selfReview),
  /different provider family/,
);
const localReview = structuredClone(registry);
localReview.dispatch.independentReview.byAuthorProviderFamily.moonshot = {
  harness: "pi",
  provider: "omlx",
  model: "qwen3.8-27b",
};
assert.throws(
  () => routing.validateModelRoutingRegistry(localReview),
  /frontier provider/,
);

// Preset-strategy harnesses may not define tier or role bindings.
const unsafePreset = structuredClone(registry);
unsafePreset.harnesses.synthetic = {
  strategy: "preset",
  providerFamily: "zai",
  presetBindings: {
    fast: { profile: "fast", provider: "zai", model: "z-ai/glm-5.3" },
  },
  tiers: {
    standard: { provider: "zai", model: "z-ai/glm-5.3" },
  },
};
assert.throws(
  () => routing.validateModelRoutingRegistry(unsafePreset),
  /preset.*must not define tier or role bindings/,
);
' "$repo"

pi_coder_route="$(
  node "$repo/scripts/resolve-model-route.mjs" \
    --harness pi \
    --role coder \
    --tier standard \
    --format json
)"

node -e '
const route = JSON.parse(process.argv[1]);
if (route.role !== "coder") throw new Error("role was not preserved");
if (route.tier !== "standard") throw new Error("tier was not preserved");
if (route.harness !== "pi") throw new Error("harness was not preserved");
if (route.provider !== "qwen36") throw new Error("daily-driver provider was not resolved");
if (route.model !== "qwen3.6-35b") throw new Error("daily-driver model was not resolved");
' "$pi_coder_route"

pi_inherit_route="$(
  node "$repo/scripts/resolve-model-route.mjs" \
    --harness pi \
    --role researcher \
    --tier standard \
    --format json
)"

node -e '
const route = JSON.parse(process.argv[1]);
if (route.strategy !== "hybrid") throw new Error("Pi did not preserve hybrid fallback");
if ("provider" in route || "model" in route) {
  throw new Error("Pi silently selected an explicit provider");
}
' "$pi_inherit_route"

escape_hatch_route="$(
  node "$repo/scripts/resolve-model-route.mjs" \
    --harness claude \
    --role coder \
    --tier standard \
    --format json
)"

node -e '
const route = JSON.parse(process.argv[1]);
if (route.strategy !== "inherit") throw new Error("claude is not an inherit stub");
if ("provider" in route || "model" in route) {
  throw new Error("inherit stub must not carry model policy");
}
' "$escape_hatch_route"

preset_route="$(
  node "$repo/scripts/resolve-model-route.mjs" \
    --harness pi \
    --preset coder \
    --format json
)"

node -e '
const route = JSON.parse(process.argv[1]);
if (route.preset !== "coder") throw new Error("preset was not preserved");
if (route.role !== "coder") throw new Error("preset role was not expanded");
if (route.tier !== "standard") throw new Error("preset tier was not expanded");
if (route.model !== "qwen3.6-35b") throw new Error("preset binding was not resolved");
' "$preset_route"

review_route="$(
  node "$repo/scripts/resolve-model-route.mjs" \
    --role reviewer --tier deep \
    --review-of-harness pi --review-of-provider-family moonshot \
    --format json
)"

node -e '
const route = JSON.parse(process.argv[1]);
if (route.provider !== "zai") throw new Error("review lane provider was not pinned");
if (route.model !== "z-ai/glm-5.3") throw new Error("review lane model was not pinned");
if (route.providerFamily === "moonshot") throw new Error("review did not cross families");
' "$review_route"

routing_catalog="$(
  node "$repo/scripts/resolve-model-route.mjs" \
    --list \
    --format json
)"

node -e '
const catalog = JSON.parse(process.argv[1]);
for (const role of ["generalist", "scout", "researcher", "coder", "designer", "reviewer", "orchestrator"]) {
  if (!catalog.roles.includes(role)) throw new Error(`missing role ${role}`);
}
for (const tier of ["fast", "standard", "deep"]) {
  if (!catalog.tiers.includes(tier)) throw new Error(`missing tier ${tier}`);
}
for (const preset of ["fast", "coder", "designer", "thinker"]) {
  if (!catalog.presets.includes(preset)) throw new Error(`missing preset ${preset}`);
}
for (const harness of ["claude", "codex", "gemini", "opencode", "pi"]) {
  if (!catalog.harnesses.includes(harness)) throw new Error(`missing harness ${harness}`);
}
if (catalog.bindings.pi.strategy !== "hybrid") {
  throw new Error("catalog does not expose hybrid local-worker strategy");
}
if (catalog.bindings.pi.roleOverrides.coder.deep.provider !== "moonshot") {
  throw new Error("catalog does not expose the frontier escalation binding");
}
' "$routing_catalog"

assert_invalid_route() {
  local expected="$1" invalid_output invalid_status
  shift

  set +e
  invalid_output="$(node "$repo/scripts/resolve-model-route.mjs" "$@" 2>&1)"
  invalid_status=$?
  set -e

  if [ "$invalid_status" -eq 0 ]; then
    echo "model resolver accepted an invalid route: $*" >&2
    exit 1
  fi

  grep -Fq "$expected" <<<"$invalid_output" || {
    echo "model resolver did not explain the invalid route: $*" >&2
    exit 1
  }
}

assert_invalid_route 'unknown role "fortune_teller"' \
  --harness pi --role fortune_teller --tier standard
assert_invalid_route 'unknown tier "limitless"' \
  --harness pi --role researcher --tier limitless
assert_invalid_route 'unknown harness "telegraph"' \
  --harness telegraph --role researcher --tier standard
assert_invalid_route 'unknown preset "oracle"' \
  --harness pi --preset oracle
assert_invalid_route 'review provenance is only valid for reviewer routes' \
  --harness pi --preset designer --review-of-harness pi
assert_invalid_route 'reviewer routes must use tier deep' \
  --role reviewer --tier fast --review-of-harness pi

echo "model routing test passed"
