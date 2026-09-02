import assert from "node:assert/strict";
import test from "node:test";
import { bindSpawnTask } from "./src/spawn-route.ts";
import type { ParentContext, SpawnTask } from "./src/domain.ts";

const parent: ParentContext = {
  parentCwd: "/workspace",
  projectTrusted: true,
};

function task(overrides: Partial<SpawnTask> = {}): SpawnTask {
  return {
    prompt: "Inspect the project",
    title: "profile test",
    cwd: "/workspace",
    role: "coder",
    tier: "standard",
    parent,
    ...overrides,
  };
}

test("bindSpawnTask resolves the logical profile before backend launch", () => {
  const bound = bindSpawnTask("pi", task());

  assert.equal(bound.model, "qwen3.6-35b");
  assert.deepEqual(bound.route, {
    harness: "pi",
    role: "coder",
    tier: "standard",
    strategy: "hybrid",
    providerFamily: "local",
    provider: "qwen36",
    model: "qwen3.6-35b",
    modelSource: "registry",
    reasoningSource: "inherit",
  });
});

test("bindSpawnTask escalates deep coder work to the frontier provider", () => {
  const bound = bindSpawnTask("pi", task({ tier: "deep" }));

  assert.equal(bound.route.provider, "moonshot");
  assert.equal(bound.model, "moonshotai/kimi-k3");
  assert.equal(bound.route.providerFamily, "moonshot");
});

test("bindSpawnTask preserves explicit model and effort overrides", () => {
  const bound = bindSpawnTask(
    "pi",
    task({ model: "custom-alias", reasoningEffort: "minimal" }),
  );

  assert.equal(bound.model, "custom-alias");
  assert.equal(bound.reasoningEffort, "minimal");
  assert.equal(bound.route.modelSource, "explicit");
  assert.equal(bound.route.reasoningSource, "explicit");
});

test("bindSpawnTask uses the explicit Pi harness for a local scout", () => {
  const bound = bindSpawnTask("pi", task({ role: "scout", tier: "fast" }));

  assert.equal(bound.route.harness, "pi");
  assert.equal(bound.model, "qwen3.6-35b");
});

test("bindSpawnTask records the inherited provider family for Pi work", () => {
  const bound = bindSpawnTask(
    "pi",
    task({
      role: "researcher",
      parent: {
        ...parent,
        inheritedModel: { provider: "omlx", id: "qwen3.8-27b" },
      },
    }),
  );

  assert.equal(bound.route.providerFamily, "local");
});

test("bindSpawnTask requires author provider provenance for Pi reviews", () => {
  assert.throws(
    () =>
      bindSpawnTask(
        "pi",
        task({ role: "reviewer", tier: "deep", reviewOfHarness: "pi" }),
      ),
    /reviewOfProviderFamily.*required/i,
  );
});

test("bindSpawnTask binds the review lane's cross-family model", () => {
  for (const [family, expectedProvider, expectedModel] of [
    ["local", "moonshot", "moonshotai/kimi-k3"],
    ["moonshot", "zai", "z-ai/glm-5.3"],
    ["zai", "moonshot", "moonshotai/kimi-k3"],
  ] as const) {
    const bound = bindSpawnTask(
      "pi",
      task({
        role: "reviewer",
        tier: "deep",
        reviewOfHarness: "pi",
        reviewOfProviderFamily: family,
      }),
    );
    assert.equal(bound.route.provider, expectedProvider);
    assert.equal(bound.model, expectedModel);
    assert.notEqual(bound.route.providerFamily, family);
    assert.equal(bound.route.reviewOfProviderFamily, family);
  }
});

test("bindSpawnTask rejects reviewer model and reasoning overrides", () => {
  assert.throws(
    () =>
      bindSpawnTask(
        "pi",
        task({
          role: "reviewer",
          tier: "deep",
          reviewOfHarness: "pi",
          reviewOfProviderFamily: "local",
          reasoningEffort: "low",
        }),
      ),
    /reviewer.*overrides/i,
  );
});

test("bindSpawnTask rejects review provenance on non-reviewer roles", () => {
  assert.throws(
    () =>
      bindSpawnTask(
        "pi",
        task({ role: "researcher", reviewOfHarness: "pi" }),
      ),
    /review provenance.*reviewer routes/i,
  );
});
