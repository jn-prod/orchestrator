# Orchestrator

A runtime for composing an agent from independent capabilities, domain context, private memory adapters and execution tools.

This repository contains the orchestration layer only. It is not a capability catalogue, a domain knowledge base or a personal memory store.

## Architecture

```text
User request
    |
    v
Orchestrator runtime
    |-- Context adapters       <- domain repositories (for example, gluten)
    |-- Capability adapters    <- capacities
    |-- Memory adapters        <- private memory, injected at runtime
    |-- Model / planner
    |-- Policy and approvals
    '-- Tool adapters
```

The runtime coordinates these ports. It does not own their data.

## Boundaries

- **orchestrator** owns execution flow, dependency composition, policy enforcement and adapter contracts.
- **capacities** owns reusable, domain-agnostic capabilities (skills and their resources).
- **domain repositories** own domain-specific knowledge and workflows.
- **memory** remains private. It must never be copied, vendored, submoduled or referenced by a public source artifact.
- The orchestrator must not depend on a specific domain repository or expose private context in logs, prompts, fixtures or tests.

The runtime consumes capabilities and memory through configured adapters. No private repository URL, token or personal data belongs in this repository.

## Status

Initial architecture scaffold. Provider/model integrations, concrete capability loading, memory storage and tool adapters are intentionally not selected yet.
