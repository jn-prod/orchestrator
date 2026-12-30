# Public static distribution

## Hosting model

The public entry point is a static GitHub Pages site built from `site/` in this repository. The repository remains the source of truth for agent definitions and the discovery contract.

GitHub Pages distributes documents; it does not run the Orchestrator runtime. There is no hosted MCP endpoint, dynamic API, credential proxy or server-side execution environment.

## Public endpoints

- `/`: human-readable entry point.
- `/llms.txt`: ecosystem instructions for LLM clients (French, primary).
- `/en/llms.txt`: ecosystem instructions for LLM clients (English).
- `/ecosystem.json`: versioned ecosystem manifest — the three domains (nutrition, training, outdoor events), their statuses, canonical URLs, skills and licenses. The registry indexes; it owns no domain content. A domain declared `in-preparation` publishes no entrypoint yet. A domain declared `experimental` publishes its entrypoint, skill and schema under a registry path until it earns a subdomain; its coverage is not yet proven and its license may still be undecided.
- `/evenements/llms.txt`: outdoor-events domain entry point (experimental, French).
- `/evenements/skills/vtt-discovery/SKILL.md`: event-discovery skill.
- `/evenements/schemas/event.schema.json`: discovery-response contract (v0.1.0), with real examples under `/evenements/examples/`.
- `/agents.json`: versioned agent registry.
- `/.well-known/agent.json`: discovery metadata.
- `/agents/{id}.json`: declarative agent definition.
- `/schemas/agent.schema.json`: agent definition contract.
- `/schemas/registry.schema.json`: registry contract.
- `/schemas/ecosystem.schema.json`: ecosystem manifest contract.

## Composition model

An agent definition separates three concerns:

- `contexts`: source repositories and entry points that provide domain-specific knowledge.
- `capabilities`: reusable, domain-agnostic skills and capability catalogues.
- `composition`: the application context in which selected capabilities are intended to be applied.

A composition does not turn a capability repository into a business domain. For example, `frontend` is a composition profile: it applies reusable skills from `capacities` to frontend engineering work. `capacities` remains domain-agnostic and can be reused with other application contexts. `gluten`, by contrast, provides a functional domain context and its domain-specific knowledge and skills.

The general agent can compose available domain contexts and reusable capabilities according to the request. The specialized definitions are reusable presets, not separate runtimes.

Definitions are descriptive configuration. They do not grant tool access and cannot enforce permissions by themselves. A client runtime must validate the definition, resolve only trusted sources, enforce the policy and obtain approval before consequential operations.

## Read, write and execution

### Public reads

Public context and skills can be fetched over HTTPS from GitHub Pages, raw GitHub content URLs and public repository APIs.

### Writes

Writing to GitHub requires an authenticated client integration. Grant the narrowest permissions needed for the operation. Do not expose access tokens in prompts, browser code, agent definitions, repository files or Pages artifacts.

The declared `github.write` permission defaults to `require-approval`. The client must enforce this requirement; the static site cannot.

### Code execution

Code execution requires a runtime supplied by the client, such as a local process, sandbox or an explicitly configured execution tool. The static site does not execute downloaded code.

## Repository ownership

- Orchestrator owns the registry, schemas, definitions and orchestration contracts.
- Gluten owns its domain knowledge and domain-specific skills.
- Capacities owns reusable, domain-agnostic capabilities that can be applied across functional domains and application contexts.
- The outdoor-events domain has no owning repository yet: its experimental skill and event schema are hosted by the registry under `/evenements/` until the domain earns its own repository or subdomain. This is the one deliberate exception to the rule below, and it holds no event inventory.

The registry links to these repositories; it does not vendor or duplicate their contents.
