import assert from "node:assert/strict";
import { test } from "node:test";
import {
  assertIndependentReviewRoute,
  bindModelRoute,
  bindReviewerRoute,
} from "./model-routing.ts";

test("Pi binds explicit local scout work to Qwen", () => {
  assert.deepEqual(
    bindModelRoute({ harness: "pi", role: "scout", tier: "fast" }),
    {
      harness: "pi",
      role: "scout",
      tier: "fast",
      strategy: "hybrid",
      providerFamily: "local",
      provider: "qwen36",
      model: "qwen3.6-35b",
      modelSource: "registry",
      reasoningSource: "inherit",
    },
  );
});

test("Pi binds deep coder work to the frontier provider", () => {
  const route = bindModelRoute({ harness: "pi", role: "coder", tier: "deep" });

  assert.equal(route.provider, "moonshot");
  assert.equal(route.model, "moonshotai/kimi-k3");
  assert.equal(route.providerFamily, "moonshot");
});

test("independent review requires provenance and crosses families", () => {
  assert.throws(
    () =>
      assertIndependentReviewRoute({
        harness: "pi",
        role: "reviewer",
        tier: "deep",
        reviewOfHarness: "pi",
      }),
    /reviewOfProviderFamily.*required/i,
  );
  for (const [family, expectedProvider] of [
    ["local", "moonshot"],
    ["moonshot", "zai"],
    ["zai", "moonshot"],
  ] as const) {
    const route = bindReviewerRoute({
      harness: "pi",
      role: "reviewer",
      tier: "deep",
      reviewOfHarness: "pi",
      reviewOfProviderFamily: family,
    });
    assert.equal(route.provider, expectedProvider);
    assert.notEqual(route.providerFamily, family);
  }
});

test("bindModelRoute gives explicit model and effort overrides precedence", () => {
  const route = bindModelRoute({
    harness: "pi",
    role: "coder",
    tier: "standard",
    model: "custom-alias",
    reasoningEffort: "low",
  });

  assert.equal(route.model, "custom-alias");
  assert.equal(route.reasoningEffort, "low");
  assert.equal(route.modelSource, "explicit");
  assert.equal(route.reasoningSource, "explicit");
});

test("bindModelRoute preserves Pi hybrid fallback without selecting a provider", () => {
  assert.deepEqual(
    bindModelRoute({ harness: "pi", role: "researcher", tier: "fast" }),
    {
      harness: "pi",
      role: "researcher",
      tier: "fast",
      strategy: "hybrid",
      providerFamily: "dynamic",
      modelSource: "inherit",
      reasoningSource: "inherit",
    },
  );
});

test("bindModelRoute records the actual provider family for Pi overrides", () => {
  const route = bindModelRoute({
    harness: "pi",
    role: "coder",
    tier: "standard",
    provider: "zai",
    model: "z-ai/glm-5.3",
  });

  assert.equal(route.providerFamily, "zai");
});

test("bindModelRoute derives Pi provider provenance from model-only hints", () => {
  assert.equal(
    bindModelRoute({
      harness: "pi",
      role: "scout",
      tier: "fast",
      model: "zai/z-ai/glm-5.3",
    }).providerFamily,
    "zai",
  );
  assert.equal(
    bindModelRoute({
      harness: "pi",
      role: "scout",
      tier: "fast",
      model: "unregistered-model",
    }).providerFamily,
    "unknown",
  );
});
