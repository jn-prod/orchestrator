import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const readJson = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));
const registry = await readJson("../site/agents.json");
const agentIds = new Set();

assert.equal(registry.schemaVersion, "1.0.0");
assert.ok(Array.isArray(registry.agents) && registry.agents.length > 0);

for (const entry of registry.agents) {
  assert.match(entry.id, /^[a-z0-9][a-z0-9-]*$/);
  assert.match(entry.version, /^\d+\.\d+\.\d+$/);
  assert.ok(!agentIds.has(entry.id), `Duplicate agent id: ${entry.id}`);
  agentIds.add(entry.id);

  const definitionUrl = new URL(entry.definition);
  const expectedPrefix = "https://agents.nicolasjouanno.com/agents/";
  assert.ok(entry.definition.startsWith(expectedPrefix), `Unexpected definition URL: ${entry.definition}`);
  const relativePath = `../site/agents/${definitionUrl.pathname.split("/").at(-1)}`;
  const agent = await readJson(relativePath);

  assert.equal(agent.id, entry.id);
  assert.equal(agent.version, entry.version);
  assert.equal(agent.schemaVersion, registry.schemaVersion);
  assert.ok(Array.isArray(agent.contexts));
  assert.ok(Array.isArray(agent.capabilities));
  assert.ok(Array.isArray(agent.tools.required));
  assert.ok(Array.isArray(agent.tools.optional));
  assert.equal(agent.policy.default, "deny");

  if (agent.composition) {
    assert.equal(typeof agent.composition.targetContext, "string");
    assert.ok(agent.composition.targetContext.length > 0);
    assert.equal(typeof agent.composition.description, "string");
    assert.ok(agent.composition.description.length > 0);
  }

  for (const context of agent.contexts) {
    assert.ok(context.repository.startsWith("https://github.com/"));
    assert.ok(context.entrypoint.startsWith("https://"));
    for (const resource of context.resources ?? []) assert.ok(resource.startsWith("https://"));
  }

  for (const capability of agent.capabilities) {
    assert.ok(capability.repository.startsWith("https://github.com/"));
    assert.ok(capability.catalog.startsWith("https://"));
    for (const skill of capability.skills ?? []) assert.ok(skill.startsWith("https://"));
  }

  for (const tool of [...agent.tools.required, ...agent.tools.optional]) {
    assert.ok(["github.read", "github.write", "web.fetch", "runtime.execute"].includes(tool), `Unknown tool: ${tool}`);
  }

  assert.equal(agent.policy.permissions["github.write"] ?? "deny", "require-approval");
  assert.equal(agent.policy.permissions["runtime.execute"] ?? "deny", "require-approval");
}

for (const path of [
  "../site/.well-known/agent.json",
  "../site/schemas/agent.schema.json",
  "../site/schemas/registry.schema.json"
]) {
  await readJson(path);
}

console.log(`Validated ${registry.agents.length} agent definitions.`);
