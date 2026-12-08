# Architecture

## Responsibility

The orchestrator is the runtime composition layer. It coordinates work but does not own reusable capabilities, domain knowledge or personal memory.

## Repository boundaries

| Repository | Owns | Must not own |
| --- | --- | --- |
| `orchestrator` | Runtime lifecycle, ephemeral planning, policy gates, adapter contracts and tool execution coordination | Capability catalogue, domain knowledge, personal memory, persistent local backlog |
| Capability repositories | Reusable domain-agnostic skills and their local resources | Runtime state, user memory, domain-specific knowledge |
| Domain repositories | Domain knowledge, domain workflows and source material | Generic runtime or generic capabilities |
| Private memory stores | Durable personal context | Task queues, project backlogs or implementation plans |

Dependencies point inward through ports: the orchestrator may consume configured capability and context providers, but those repositories do not depend on the orchestrator.

## Runtime flow

1. Receive a user request.
2. Retrieve relevant domain context and optional private memory through injected adapters.
3. Discover capability metadata; load only the capabilities selected for the request.
4. Ask the planner to produce an ephemeral execution plan.
5. Pass the plan through policy and approval gates.
6. Execute the authorized plan through tool adapters, including ticketing operations when needed.
7. Persist only explicitly selected durable context through the memory adapter; never persist the execution plan or task backlog.

No tool execution may happen before policy authorization. Memory is optional and must be provided at runtime; it is never bundled into this repository.

## Work tracking

GitHub Issues is the sole persistent work tracker.

- Work owned by this repository is tracked in this repository's issues.
- Work owned by another repository is tracked directly in that repository's issues.
- The orchestrator must inspect the target repository's conventions and search for duplicates before creating an issue.
- Cross-repository work is represented by linked issues, one per owning repository.
- No TODO, PLAN, task-list or backlog files are allowed in the orchestrator or managed repositories.
- Plans are transient execution data only. They are not written to files or durable memory.

Issue creation and updates are mutations and must pass through the normal policy authorization gate.

## Ports

- `context`: loads domain context for a request.
- `memory`: optionally retrieves and records private context; execution plans are never sent to `memory.record`.
- `capabilities`: discovers capability metadata and loads selected capability instructions/resources.
- `planner`: turns a request and available context/capabilities into an ephemeral execution plan; receives read-only ticketing operations.
- `ticketing`: inspects repository conventions, searches existing issues, creates issues and updates issues.
- `policy`: authorizes or blocks the proposed plan.
- `executor`: executes an authorized plan and receives the full ticketing port for authorized mutations.

The GitHub adapter uses credentials supplied by the host environment or secret manager. It does not contain repository names, private URLs or credentials as defaults. Repository-specific labels and issue templates are discovered at runtime.

The initial implementation defines the composition contract and a GitHub Issues adapter. Model vendors, capability transport, storage engines and approval UX remain host-level adapter decisions.

## Public repository constraints

- No dependency on a private Git repository at build or install time.
- No committed secrets, user memory, private prompts, domain datasets or local machine paths.
- No private repository names or URLs in runtime defaults.
- Adapters receive credentials through the host environment or secret manager, never source files.
- Tests use synthetic fixtures only.
