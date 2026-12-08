import assert from "node:assert/strict";
import test from "node:test";
import { createOrchestrator } from "../src/orchestrator.mjs";

function ports(overrides = {}) {
  const calls = [];
  const base = {
    context: { async load() { calls.push("context"); return { domain: "fixture" }; } },
    capabilities: {
      async discover() { calls.push("discover"); return [{ name: "example" }]; },
      async load({ selection }) { calls.push("load-capabilities"); return selection; },
    },
    planner: {
      async plan({ capabilities }) {
        calls.push("plan");
        return { capabilities: capabilities.map(({ name }) => name), steps: ["example"] };
      },
    },
    policy: { async authorize() { calls.push("authorize"); return { allowed: true }; } },
    executor: { async execute() { calls.push("execute"); return { ok: true }; } },
  };
  return { ports: { ...base, ...overrides }, calls };
}

test("runs the authorized plan through injected ports", async () => {
  const { ports: dependencies, calls } = ports();
  const agent = createOrchestrator(dependencies);
  const result = await agent.run("  do the task  ");

  assert.deepEqual(result, { status: "completed", result: { ok: true } });
  assert.deepEqual(calls, [
    "context", "discover", "plan", "load-capabilities", "authorize", "execute",
  ]);
});

test("does not execute a blocked plan", async () => {
  const { ports: dependencies, calls } = ports({
    policy: { async authorize() { calls.push("authorize"); return { allowed: false, reason: "approval required" }; } },
  });
  const result = await createOrchestrator(dependencies).run("do the task");

  assert.deepEqual(result, { status: "blocked", reason: "approval required" });
  assert.equal(calls.includes("execute"), false);
});

test("keeps memory optional and records only after successful execution", async () => {
  const { ports: dependencies, calls } = ports({
    memory: {
      async retrieve() { calls.push("memory-retrieve"); return { note: "synthetic" }; },
      async record() { calls.push("memory-record"); },
    },
  });
  const result = await createOrchestrator(dependencies).run("do the task");

  assert.equal(result.status, "completed");
  assert.ok(calls.includes("memory-retrieve"));
  assert.ok(calls.includes("memory-record"));
});

test("rejects empty requests and incomplete ports", async () => {
  const { ports: dependencies } = ports();
  assert.throws(() => createOrchestrator({}), /context\.load/);
  await assert.rejects(createOrchestrator(dependencies).run("  "), /non-empty string/);
});
