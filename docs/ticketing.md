# GitHub ticketing contract

## Source of truth

GitHub Issues is the only durable record of work to be done. The orchestrator does not maintain its own backlog.

The rule applies to this repository and every repository managed by an orchestrator instance:

- Create an issue in the repository that owns the work.
- Do not mirror another repository's issue into the orchestrator repository.
- For work spanning repositories, create one issue in each affected repository and cross-reference the issues.
- Do not create TODO, PLAN, task-list, sprint-plan or backlog files.
- Do not persist execution plans in files, logs, durable memory or generated artifacts.

A plan may be constructed in memory to execute the current request. It is transient and must not be recorded as project state.

## Repository discovery

Before creating an issue, the agent must:

1. Inspect the target repository's issue forms/templates, labels, `AGENTS.md`, `CONTRIBUTING.md` and `GOVERNANCE.md` when present.
2. Search open and closed issues for an existing item covering the same need.
3. Use the repository's existing template and labels.
4. If no template exists, create a concise issue with context, expected outcome and acceptance criteria, using only existing labels.
5. Avoid placing private memory, credentials or sensitive information in an issue.

Do not infer a repository's workflow from another repository. In particular, do not impose the orchestrator's issue forms or labels on a managed repository.

## Port contract

The host injects a ticketing port. The planner receives only its read operations; the executor receives the full port after policy authorization. The GitHub adapter also requires an explicit allowlist of repositories from host configuration; it cannot mutate an arbitrary repository merely because the token can access it.

```ts
interface Issue {
  number: number;
  title: string;
  body: string;
  url: string;
  state: "open" | "closed";
  labels: string[];
}

interface TicketingPort {
  inspectRepository(input: {
    repository: string;
    signal?: AbortSignal;
  }): Promise<{
    labels: Array<{ name: string; description?: string }>;
    issueTemplates: Array<{ path: string; content: string }>;
    contributionGuides: Array<{ path: string; content: string }>;
  }>;

  findIssues(input: {
    repository: string;
    query: string;
    state?: "open" | "closed" | "all";
    signal?: AbortSignal;
  }): Promise<Issue[]>;

  createIssue(input: {
    repository: string;
    title: string;
    body: string;
    labels?: string[];
    signal?: AbortSignal;
  }): Promise<Issue & { created: boolean }>;

  updateIssue(input: {
    repository: string;
    issueNumber: number;
    changes: {
      title?: string;
      body?: string;
      state?: "open" | "closed";
      labels?: string[];
    };
    signal?: AbortSignal;
  }): Promise<Issue>;
}
```

The GitHub adapter is a transport adapter, not a project manager. It discovers repository conventions and exposes GitHub Issues operations. It does not create local task state. The host must configure the repository allowlist and supply credentials with the minimum required permissions.

## Authorization

Issue creation and updates are writes. They must be represented in the proposed execution plan and authorized by the policy port before the executor receives the write-capable ticketing port.

The GitHub adapter performs a duplicate-title check before creating an issue. Callers should still search semantically before creation; title equality cannot detect every duplicate.
