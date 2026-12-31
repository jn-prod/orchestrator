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


// Ecosystem manifest: three domains. A domain declared in-preparation must
// not publish entrypoints, resources or skills yet; a live domain must
// publish all three at canonical https URLs with a license; an experimental
// domain publishes entrypoints, resources and skills under its canonical
// base, with declared licenses, but its coverage may still be unproven.
// An experimental domain may still reference resources its Pages artifact
// does not serve yet at raw URLs of its own repository. Domain content
// lives in the domain's own repository; this registry only references it.
const ecosystem = await readJson("../site/ecosystem.json");
assert.equal(ecosystem.schemaVersion, "1.0.0");
assert.equal(ecosystem.entrypoint, "https://agents.nicolasjouanno.com/llms.txt");
assert.ok(Array.isArray(ecosystem.domains) && ecosystem.domains.length > 0);
const domainIds = new Set();
const domainsById = new Map();
for (const domain of ecosystem.domains) {
  assert.match(domain.id, /^[a-z0-9][a-z0-9-]*$/);
  assert.ok(!domainIds.has(domain.id), `Duplicate domain id: ${domain.id}`);
  domainIds.add(domain.id);
  domainsById.set(domain.id, domain);
  assert.ok(["live", "experimental", "in-preparation"].includes(domain.status), `Unknown domain status: ${domain.status}`);
  assert.equal(typeof domain.description, "string");
  assert.ok(domain.description.length > 0);
  assert.equal(typeof domain.provenance, "string");
  assert.ok(domain.provenance.length > 0);
  const links = [
    ...domain.entrypoints.map((entry) => entry.url),
    ...domain.resources.map((entry) => entry.url),
    ...domain.skills.map((entry) => entry.url)
  ];
  for (const url of links) assert.ok(url.startsWith("https://"), `Non-https domain link: ${url}`);
  if (domain.status === "live") {
    assert.ok(domain.canonicalBase?.startsWith("https://"), `Live domain without canonical base: ${domain.id}`);
    assert.ok(domain.entrypoints.length > 0, `Live domain without entrypoint: ${domain.id}`);
    assert.ok(domain.resources.length > 0, `Live domain without resources: ${domain.id}`);
    assert.ok(domain.skills.length > 0, `Live domain without skills: ${domain.id}`);
    assert.ok(domain.licenses.length > 0, `Live domain without license: ${domain.id}`);
    for (const url of links) {
      assert.ok(url.startsWith(domain.canonicalBase), `Live domain link outside canonical base: ${url}`);
    }
  } else if (domain.status === "experimental") {
    assert.ok(domain.canonicalBase?.startsWith("https://"), `Experimental domain without canonical base: ${domain.id}`);
    assert.ok(domain.repository?.startsWith("https://github.com/"), `Experimental domain without owning repository: ${domain.id}`);
    assert.ok(domain.entrypoints.length > 0, `Experimental domain without entrypoint: ${domain.id}`);
    assert.ok(domain.resources.length > 0, `Experimental domain without resources: ${domain.id}`);
    assert.ok(domain.skills.length > 0, `Experimental domain without skills: ${domain.id}`);
    assert.ok(domain.licenses.length > 0, `Experimental domain without license: ${domain.id}`);
    const rawBase = domain.repository.replace("https://github.com/", "https://raw.githubusercontent.com/") + "/";
    for (const url of links) {
      assert.ok(
        url.startsWith(domain.canonicalBase) || url.startsWith(rawBase),
        `Experimental domain link outside canonical base and repository: ${url}`
      );
    }
  } else {
    assert.equal(domain.canonicalBase, null, `In-preparation domain must not claim a canonical base: ${domain.id}`);
    assert.equal(links.length, 0, `In-preparation domain must not publish links yet: ${domain.id}`);
  }
}
// Compositions follow the same status semantics as domains: a live
// composition only assembles live domains and publishes entrypoints,
// resources and skills at canonical URLs of those domains; an experimental
// composition publishes the same but may assemble an experimental domain; a
// composition in preparation publishes no links yet. The registry only
// references the owning domains' canonical URLs, it hosts no copy of domain
// content; the one file it may host is the composition's own umbrella skill,
// at /compositions/<id>/SKILL.md, and that file must exist in site/.
const compositionIds = new Set();
for (const composition of ecosystem.compositions ?? []) {
  assert.match(composition.id, /^[a-z0-9][a-z0-9-]*$/);
  assert.ok(!compositionIds.has(composition.id), `Duplicate composition id: ${composition.id}`);
  compositionIds.add(composition.id);
  assert.ok(["live", "experimental", "in-preparation"].includes(composition.status), `Unknown composition status: ${composition.status}`);
  assert.equal(typeof composition.name, "string");
  assert.ok(composition.name.length > 0);
  assert.equal(typeof composition.description, "string");
  assert.ok(composition.description.length > 0);
  assert.ok(Array.isArray(composition.domains) && composition.domains.length > 0, `Composition without domain: ${composition.id}`);
  assert.equal(new Set(composition.domains).size, composition.domains.length, `Composition ${composition.id} lists a domain twice`);
  for (const domainId of composition.domains) {
    assert.ok(domainIds.has(domainId), `Composition ${composition.id} references unknown domain: ${domainId}`);
  }
  const entrypoints = composition.entrypoints ?? [];
  const resources = composition.resources ?? [];
  const skills = composition.skills ?? [];
  assert.ok(Array.isArray(entrypoints) && Array.isArray(resources) && Array.isArray(skills), `Composition ${composition.id} links must be arrays`);
  const linkIds = new Set();
  for (const link of [...resources, ...skills]) {
    assert.match(link.id, /^[a-z0-9][a-z0-9-]*$/);
    assert.ok(!linkIds.has(link.id), `Duplicate link id in composition ${composition.id}: ${link.id}`);
    linkIds.add(link.id);
  }
  const links = [
    ...entrypoints.map((entry) => entry.url),
    ...resources.map((entry) => entry.url),
    ...skills.map((entry) => entry.url)
  ];
  for (const url of links) assert.ok(url.startsWith("https://"), `Non-https composition link: ${url}`);
  const canonicalBases = composition.domains.flatMap((domainId) => {
    const domain = domainsById.get(domainId);
    const bases = [domain.canonicalBase];
    if (domain.status === "experimental" && domain.repository) {
      bases.push(domain.repository.replace("https://github.com/", "https://raw.githubusercontent.com/") + "/");
    }
    return bases.filter((base) => typeof base === "string");
  });
  if (composition.status === "in-preparation") {
    assert.equal(links.length, 0, `In-preparation composition must not publish links yet: ${composition.id}`);
  } else {
    assert.ok(entrypoints.length > 0, `Published composition without entrypoint: ${composition.id}`);
    assert.ok(resources.length > 0, `Published composition without resources: ${composition.id}`);
    assert.ok(skills.length > 0, `Published composition without skills: ${composition.id}`);
    const umbrellaSkillUrl = `https://agents.nicolasjouanno.com/compositions/${composition.id}/SKILL.md`;
    for (const url of links) {
      assert.ok(
        url === umbrellaSkillUrl || canonicalBases.some((base) => url.startsWith(base)),
        `Composition ${composition.id} link outside its domains' canonical bases: ${url}`
      );
    }
    if (links.includes(umbrellaSkillUrl)) {
      const umbrellaSkill = await readFile(
        new URL(`../site/compositions/${composition.id}/SKILL.md`, import.meta.url),
        "utf8"
      );
      assert.ok(umbrellaSkill.length > 0, `Composition ${composition.id} umbrella skill is empty`);
      assert.ok(
        umbrellaSkill.includes(`name: ${composition.id}`),
        `Composition ${composition.id} umbrella skill does not declare its name`
      );
    }
    for (const domainId of composition.domains) {
      const domainStatus = domainsById.get(domainId).status;
      if (composition.status === "live") {
        assert.equal(domainStatus, "live", `Live composition ${composition.id} assembles a non-live domain: ${domainId}`);
      } else {
        assert.notEqual(domainStatus, "in-preparation", `Experimental composition ${composition.id} assembles a domain in preparation: ${domainId}`);
      }
    }
  }
}
const llms = await readFile(new URL("../site/llms.txt", import.meta.url), "utf8");
const llmsEn = await readFile(new URL("../site/en/llms.txt", import.meta.url), "utf8");
for (const domain of ecosystem.domains.filter((entry) => entry.status !== "in-preparation")) {
  for (const entrypoint of domain.entrypoints) {
    assert.ok(llms.includes(entrypoint.url), `llms.txt does not link live entrypoint: ${entrypoint.url}`);
    assert.ok(llmsEn.includes(entrypoint.url), `en/llms.txt does not link live entrypoint: ${entrypoint.url}`);
  }
}
for (const composition of ecosystem.compositions ?? []) {
  assert.ok(llms.includes("`" + composition.id + "`"), `llms.txt does not declare composition: ${composition.id}`);
  assert.ok(llmsEn.includes("`" + composition.id + "`"), `en/llms.txt does not declare composition: ${composition.id}`);
  if (composition.status !== "in-preparation") {
    for (const entrypoint of composition.entrypoints ?? []) {
      assert.ok(llms.includes(entrypoint.url), `llms.txt does not link composition entrypoint: ${entrypoint.url}`);
      assert.ok(llmsEn.includes(entrypoint.url), `en/llms.txt does not link composition entrypoint: ${entrypoint.url}`);
    }
  }
}

for (const path of [
  "../site/.well-known/agent.json",
  "../site/schemas/agent.schema.json",
  "../site/schemas/registry.schema.json",
  "../site/schemas/ecosystem.schema.json",
  "../site/ecosystem.json"
]) {
  await readJson(path);
}

console.log(`Validated ${registry.agents.length} agent definitions, ${ecosystem.domains.length} ecosystem domains and ${(ecosystem.compositions ?? []).length} compositions.`);
