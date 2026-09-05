---
name: tdd
description: "Test-first behavior changes and regression fixes using vertical red-green-refactor slices. Use when implementing behavior, reproducing a bug in tests, or improving integration tests."
---

# Test-driven development

Choose an existing public boundary that exercises the requested behavior. Infer it
from the task and project tests; ask only when choosing it changes the design or
scope materially. An established interface does not need another approval.

Work one vertical slice at a time:

1. Write a test for a concrete outcome through that boundary.
2. Run it and observe the intended failure, not a setup/import failure.
3. Make the smallest implementation that passes it.
4. Refactor when useful while keeping the test green, then take the next slice.

Expected results come from the requirement, an independent fixture, or a known
worked example. Do not reimplement the production calculation in the assertion.
Tests should survive internal refactoring. Avoid tests of private helpers, bulk
speculative test writing, and mocking the behavior under test.

Read [tests.md](tests.md) for test-design examples or [mocking.md](mocking.md) when
choosing test doubles. Use project vocabulary and existing testing conventions.
Run focused checks during the change, then the relevant broader checks before
completion. Documentation/configuration needs its own useful validation rather
than an artificial behavior test. Report any missing proof.
