/**
 * Synthetic adapters for the public end-to-end example.
 * The fixture data is intentionally generic and contains no private repository
 * content, personal memory or external service calls.
 */
export function createDemoPorts({ allowed = true } = {}) {
  const trace = [];
  const durableWrites = [];

  return {
    trace,
    durableWrites,
    ports: {
      context: {
        async load() {
          trace.push("context.load");
          return {
            domain: "sample-change-control",
            rules: [
              {
                id: "rule-17",
                condition: "production changes require a review",
                outcome: "review-required",
              },
            ],
          };
        },
      },
      memory: {
        async retrieve() {
          trace.push("memory.retrieve");
          return { preferences: ["show concise evidence"] };
        },
        async record({ input, result }) {
          trace.push("memory.record");
          durableWrites.push({ input, result });
        },
      },
      capabilities: {
        async discover() {
          trace.push("capabilities.discover");
          return [
            {
              id: "review-change",
              description: "Evaluate a proposed change against supplied rules.",
            },
          ];
        },
        async load({ selection }) {
          trace.push("capabilities.load");
          return selection.map((id) => ({
            id,
            instruction: "Compare the proposed change with the supplied rules.",
          }));
        },
      },
      planner: {
        async plan({ context, capabilities }) {
          trace.push("planner.plan");
          if (context.domain !== "sample-change-control") {
            throw new Error("Unexpected context fixture");
          }
          return {
            capabilities: capabilities.map(({ id }) => id),
            steps: [
              {
                action: "evaluate-change",
                rule: "rule-17",
              },
            ],
          };
        },
      },
      policy: {
        async authorize() {
          trace.push("policy.authorize");
          return allowed
            ? { allowed: true }
            : { allowed: false, reason: "Manual approval required" };
        },
      },
      executor: {
        async execute({ context, capabilities }) {
          trace.push("executor.execute");
          return {
            decision: "review-required",
            matchedRule: context.rules[0].id,
            capability: capabilities[0].id,
          };
        },
      },
      ticketing: {
        async inspectRepository() {
          return { labels: [], issueTemplates: [], contributionGuides: [] };
        },
        async findIssues() {
          return [];
        },
        async createIssue() {
          throw new Error("Ticket creation is not part of this read-only example");
        },
        async updateIssue() {
          throw new Error("Ticket updates are not part of this read-only example");
        },
      },
    },
  };
}
