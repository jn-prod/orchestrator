# Runtime port contracts

The runtime is deliberately provider-agnostic. The host composes the ports and owns their implementations, credentials, lifecycle and resource limits. The contracts below describe the values exchanged by `createOrchestrator(ports).run(input, { signal })`; they are not tied to a model vendor or storage engine.

All methods are asynchronous and receive an object argument. `signal` is optional and should be forwarded to cancellable I/O. Context, capability metadata, memory and tool results are untrusted inputs: validate them at adapter boundaries.

## Execution lifecycle

1. `context.load`, `memory.retrieve` (when configured) and `capabilities.discover` start concurrently.
2. `planner.plan` receives the request, loaded context, retrieved memory, discovered capability metadata and read-only ticketing operations.
3. `capabilities.load` loads the plan's selected capability identifiers.
4. `policy.authorize` evaluates the proposed plan.
5. If denied, the runtime returns `{ status: "blocked", reason }`; the executor and memory recorder are not called.
6. If allowed, `executor.execute` receives the full ticketing port and the loaded dependencies.
7. When configured, `memory.record` receives the request and execution result. It never receives the plan.

Capability loading happens before policy authorization because it is a read operation in this runtime. Adapters must not perform side effects while discovering or loading capabilities. Any consequential action belongs in the executor, after authorization.

## Contracts

### Context

```ts
interface ContextPort {
  load(input: { input: string; signal?: AbortSignal }): Promise<unknown>;
}
```

Returns the domain context relevant to the request. The runtime does not interpret its schema; the planner and executor own that contract with the configured context adapter. Keep domain-specific schemas outside this repository.

### Memory (optional)

```ts
interface MemoryPort {
  retrieve(input: { input: string; signal?: AbortSignal }): Promise<unknown>;
  record(input: {
    input: string;
    result: unknown;
    signal?: AbortSignal;
  }): Promise<void>;
}
```

Memory is absent unless the host explicitly injects it. A private memory adapter may retrieve durable context and record explicitly selected durable outcomes. It must not persist execution plans, transient task state, credentials or raw tool payloads by default. This public contract contains no private repository location or storage implementation.

### Capabilities

```ts
interface CapabilitiesPort {
  discover(input: { input: string; signal?: AbortSignal }): Promise<unknown[]>;
  load(input: {
    selection: string[];
    signal?: AbortSignal;
  }): Promise<unknown>;
}
```

`discover` returns metadata available to the planner. The planner selects capability identifiers by returning them in `plan.capabilities`. `load` resolves those identifiers into the instructions/resources the executor needs. The runtime does not prescribe a catalogue format or transport.

### Planner

```ts
interface PlannerPort {
  plan(input: {
    input: string;
    context: unknown;
    memory: unknown;
    capabilities: unknown[];
    ticketing: Pick<TicketingPort, "inspectRepository" | "findIssues">;
    signal?: AbortSignal;
  }): Promise<{
    capabilities?: string[];
    [key: string]: unknown;
  }>;
}
```

Produces an ephemeral plan for the current run. It receives ticketing read operations only. The plan is passed to policy and, only after authorization, to the executor. It must not be written to files, durable memory or generated artifacts.

### Policy

```ts
interface PolicyPort {
  authorize(input: {
    input: string;
    plan: unknown;
    signal?: AbortSignal;
  }): Promise<{ allowed: boolean; reason?: string }>;
}
```

Returns an explicit allow/deny decision. A missing or false `allowed` value blocks execution. Policy implementations should evaluate the actual proposed actions and require human approval where their risk model demands it.

### Executor

```ts
interface ExecutorPort {
  execute(input: {
    input: string;
    plan: unknown;
    context: unknown;
    memory: unknown;
    capabilities: unknown;
    ticketing: TicketingPort;
    signal?: AbortSignal;
  }): Promise<unknown>;
}
```

Executes an authorized plan and returns the durable outcome candidate. This is the only runtime stage receiving write-capable ticketing methods. Tool-specific adapters should remain behind the host's executor composition.

### Ticketing

The ticketing contract is documented in [GitHub ticketing](./ticketing.md). The planner receives only repository inspection and issue search; the executor receives create/update methods after policy authorization. The GitHub adapter additionally requires an explicit repository allowlist and host-supplied credentials.

## Runtime result

```ts
type RunResult =
  | { status: "blocked"; reason: string }
  | { status: "completed"; result: unknown };
```

Port implementations should be deterministic where practical, enforce their own input/output validation and avoid logging prompts, private memory or raw tool payloads.
