# Orchestrator

A runtime for composing an agent from independent capabilities, domain context, private memory adapters and execution tools.

This repository contains the orchestration layer only. It is not a capability catalogue, a domain knowledge base, a personal memory store or a project-management database.

## Architecture

```text
User request
    |
    v
Orchestrator runtime
    |-- Context adapters       <- functional domain repositories
    |-- Capability adapters    <- domain-agnostic capability repositories
    |-- Composition profiles   <- apply capabilities to an application context
    |-- Memory adapters        <- private memory, injected at runtime
    |-- Model / planner
    |-- Policy and approvals
    |-- Ticketing adapter      <- GitHub Issues
    '-- Tool adapters
```

The runtime coordinates these ports. It does not own their data. A composition profile such as `frontend` selects reusable capabilities from `capacities` for frontend work; it does not make Capacities a frontend domain repository. The same capability catalogue can be composed with other projects and functional domains.

## Public agent registry

The `site/` directory is the static public distribution for GitHub Pages. It publishes the ecosystem manifest (three domains: gluten-free nutrition, training, outdoor events), the agent registry, versioned declarative definitions, JSON Schemas, and LLM discovery instructions. Only the nutrition domain is live today, canonical at `gluten.nicolasjouanno.com`; the registry points to it and owns no domain content. The site does not host a runtime, dynamic API, MCP server or credentials. Client environments provide model access, authenticated GitHub tools, execution and approval enforcement. See [public distribution](docs/public-distribution.md).

The Pages workflow deploys `site/` after registry validation. Configure the repository's Pages source as **GitHub Actions** and point the `agents.nicolasjouanno.com` DNS record to GitHub Pages using GitHub's documented custom-domain setup.

## Runnable example

The example composes the real runtime with deterministic, synthetic adapters. It exercises context retrieval, capability discovery/loading, planning, policy authorization, execution and optional memory recording. It uses no LLM, network, credentials or private repository.

Requires Node.js 26.

```sh
node examples/minimal-run.mjs
```

Run the integration tests with `pnpm test`. The example's public port contracts and lifecycle are described in [docs/ports.md](docs/ports.md).

Representative output:

```json
{
  "result": {
    "status": "completed",
    "result": {
      "decision": "review-required",
      "matchedRule": "rule-17",
      "capability": "review-change"
    }
  },
  "trace": [
    "context.load",
    "memory.retrieve",
    "capabilities.discover",
    "planner.plan",
    "capabilities.load",
    "policy.authorize",
    "executor.execute",
    "memory.record"
  ]
}
```

## Work tracking

GitHub Issues is the only persistent work tracker.

- Work concerning this repository is tracked in its GitHub Issues.
- Work concerning a managed repository is tracked in that repository's GitHub Issues.
- The orchestrator inspects repository-specific issue templates, labels and contribution guidance before creating an issue, and searches for duplicates.
- Cross-repository work uses linked issues in each owning repository.
- No TODO, PLAN, task-list or backlog files are maintained in this repository or managed repositories.
- Execution plans are ephemeral. They are not persisted to files or durable memory.

See [the ticketing contract](docs/ticketing.md).

## Boundaries

- **orchestrator** owns execution flow, dependency composition, policy enforcement and adapter contracts.
- Capability repositories own reusable, domain-agnostic capabilities (skills and their resources).
- Domain repositories own functional domain-specific knowledge and workflows.
- Private memory remains separately configured. It must never be copied, vendored, submoduled or referenced by a public source artifact.
- The orchestrator must not expose private context in logs, prompts, fixtures or tests.

No private repository URL, token or personal data belongs in this repository.

## Development

Requires Node.js 26.

```sh
pnpm test
pnpm check
```

The GitHub adapter is dependency-free. The host application supplies its token, fetch implementation and explicit allowlist of repositories it may manage; no repository is enabled by default.
