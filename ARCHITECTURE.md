# Architecture

## Responsibility

The orchestrator is the runtime composition layer. It coordinates work but does not own reusable capabilities, domain knowledge or personal memory.

## Repository boundaries

| Repository | Owns | Must not own |
| --- | --- | --- |
| `orchestrator` | Runtime lifecycle, planning flow, policy gates, adapter contracts and tool execution coordination | Capability catalogue, domain knowledge, personal memory |
| `capacities` | Reusable domain-agnostic skills and their local resources | Runtime state, user memory, domain-specific knowledge |
| Domain repositories (for example, `gluten`) | Domain knowledge, domain workflows and source material | Generic runtime or generic capabilities |
| `memory` (private) | Personal/private context and durable user memory | Public runtime code or distributable capability assets |

Dependencies point inward through ports: the orchestrator may consume configured capability and context providers, but those repositories do not depend on the orchestrator.

## Runtime flow

1. Receive a user request.
2. Retrieve relevant domain context and optional private memory through injected adapters.
3. Discover capability metadata; load only the capabilities selected for the request.
4. Ask the planner to produce an explicit plan.
5. Pass the plan through policy and approval gates.
6. Execute the authorized plan through tool adapters.
7. Persist only the explicitly configured outcome through the memory adapter.

No tool execution may happen before policy authorization. Memory is optional and must be provided at runtime; it is never bundled into this repository.

## Ports

- `context`: loads domain context for a request.
- `memory`: optionally retrieves and records private context.
- `capabilities`: discovers capability metadata and loads selected capability instructions/resources.
- `planner`: turns request and available context/capabilities into a plan.
- `policy`: authorizes or blocks the proposed plan.
- `executor`: executes an authorized plan using configured tools.

The initial implementation defines only the composition contract. Model vendors, tool protocols, storage engines, capability transport and approval UX remain adapter decisions.

## Public repository constraints

- No dependency on a private Git repository at build or install time.
- No committed secrets, user memory, private prompts, domain datasets or local machine paths.
- No private repository names or URLs in runtime defaults.
- Adapters receive credentials through the host environment or secret manager, never source files.
- Tests use synthetic fixtures only.
