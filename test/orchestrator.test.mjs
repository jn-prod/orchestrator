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
      async plan({ capabilities, ticketing }) {
        calls.push("plan");
        assert.equal(typeof ticketing.inspectRepository, "function");
        assert.equal(typeof ticketing.findIssues, "function");
        assert.equal(ticketing.createIssue, undefined);
        return { capabilities: capabilities.map(({ name }) => name), steps: ["example"] };
      },
    },
    policy: { async authorize() { calls.push("authorize"); return { allowed: true }; } },
    executor: {
      async execute({ ticketing }) {
        calls.push("execute");
        assert.equal(typeof ticketing.createIssue, "function");
        return { ok: true };
      },
    },
    ticketing: {
      async inspectRepository() { return { labels: [], issueTemplates: [] }; },
      async findIssues() { return []; },
      async createIssue() { return { created: true }; },
      async updateIssue() { return {}; },
    },
  };
  return { ports: { ...base, ...overrides }, calls };
}

test("runs an authorized plan through injected ports", async () => {
  const { ports: dependencies, calls } = ports();
  const result = await createOrchestrator(dependencies).run("  do the task  ");

  assert.deepEqual(result, { status: "completed", result: { ok: true } });
  assert.deepEqual(calls, [
    "context", "discover", "plan", "load-capabilities", "authorize", "execute",
  ]);
});

test("does not execute or expose write-capable ticketing for a blocked plan", async () => {
  const { ports: dependencies, calls } = ports({
    policy: { async authorize() { return { allowed: false, reason: "approval required" }; } },
  });
  const result = await createOrchestrator(dependencies).run("do the task");

  assert.deepEqual(result, { status: "blocked", reason: "approval required" });
  assert.equal(calls.includes("execute"), false);
});

test("keeps memory optional and never records the execution plan", async () => {
  let recorded;
  const { ports: dependencies } = ports({
    memory: {
      async retrieve() { return { note: "synthetic" }; },
      async record(entry) { recorded = entry; },
    },
  });
  const result = await createOrchestrator(dependencies).run("do the task");

  assert.equal(result.status, "completed");
  assert.deepEqual(Object.keys(recorded).sort(), ["input", "result", "signal"]);
  assert.equal("plan" in recorded, false);
});

test("rejects empty requests and incomplete ports", async () => {
  const { ports: dependencies } = ports();
  assert.throws(() => createOrchestrator({}), /context\.load/);
  const missingTicketing = { ...dependencies };
  delete missingTicketing.ticketing;
  assert.throws(() => createOrchestrator(missingTicketing), /ticketing\.inspectRepository/);
  await assert.rejects(createOrchestrator(dependencies).run("  "), /non-empty string/);
});
