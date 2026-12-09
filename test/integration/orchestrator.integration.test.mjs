import assert from "node:assert/strict";
import test from "node:test";
import { createOrchestrator } from "../../src/orchestrator.mjs";
import { createDemoPorts } from "../../examples/fixtures.mjs";

const request =
  "Evaluate a proposed production change against the supplied policy.";

test("composes context, capabilities, policy, executor and durable memory", async () => {
  const { ports, trace, durableWrites } = createDemoPorts();
  const result = await createOrchestrator(ports).run(request);

  assert.deepEqual(result, {
    status: "completed",
    result: {
      decision: "review-required",
      matchedRule: "rule-17",
      capability: "review-change",
    },
  });
  assert.deepEqual(trace, [
    "context.load",
    "memory.retrieve",
    "capabilities.discover",
    "planner.plan",
    "capabilities.load",
    "policy.authorize",
    "executor.execute",
    "memory.record",
  ]);
  assert.deepEqual(durableWrites, [
    {
      input: request,
      result: result.result,
    },
  ]);
  assert.equal("plan" in durableWrites[0], false);
});

test("does not execute or record memory when policy denies the plan", async () => {
  const { ports, trace, durableWrites } = createDemoPorts({ allowed: false });
  const result = await createOrchestrator(ports).run(request);

  assert.deepEqual(result, {
    status: "blocked",
    reason: "Manual approval required",
  });
  assert.equal(trace.includes("executor.execute"), false);
  assert.equal(trace.includes("memory.record"), false);
  assert.deepEqual(durableWrites, []);
});
