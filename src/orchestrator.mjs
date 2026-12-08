const requiredMethods = {
  context: ["load"],
  capabilities: ["discover", "load"],
  planner: ["plan"],
  policy: ["authorize"],
  executor: ["execute"],
};

function assertPorts(ports) {
  for (const [name, methods] of Object.entries(requiredMethods)) {
    const port = ports?.[name];
    for (const method of methods) {
      if (typeof port?.[method] !== "function") {
        throw new TypeError(`Missing port method: ${name}.${method}`);
      }
    }
  }

  if (ports.memory != null) {
    for (const method of ["retrieve", "record"]) {
      if (typeof ports.memory[method] !== "function") {
        throw new TypeError(`Missing port method: memory.${method}`);
      }
    }
  }
}

/**
 * Compose the agent runtime from injected ports.
 *
 * No model, capability source, memory store or tool provider is selected here.
 * The host application supplies those implementations.
 */
export function createOrchestrator(ports) {
  assertPorts(ports);

  return Object.freeze({
    async run(input, { signal } = {}) {
      if (typeof input !== "string" || input.trim().length === 0) {
        throw new TypeError("input must be a non-empty string");
      }

      const request = input.trim();
      const [context, memory, availableCapabilities] = await Promise.all([
        ports.context.load({ input: request, signal }),
        ports.memory?.retrieve({ input: request, signal }) ?? null,
        ports.capabilities.discover({ input: request, signal }),
      ]);

      const plan = await ports.planner.plan({
        input: request,
        context,
        memory,
        capabilities: availableCapabilities,
        signal,
      });

      const loadedCapabilities = await ports.capabilities.load({
        selection: plan?.capabilities ?? [],
        signal,
      });

      const decision = await ports.policy.authorize({
        input: request,
        plan,
        signal,
      });

      if (!decision?.allowed) {
        return {
          status: "blocked",
          reason: decision?.reason ?? "Plan not authorized",
        };
      }

      const result = await ports.executor.execute({
        input: request,
        plan,
        context,
        memory,
        capabilities: loadedCapabilities,
        signal,
      });

      if (ports.memory) {
        await ports.memory.record({
          input: request,
          plan,
          result,
          signal,
        });
      }

      return { status: "completed", result };
    },
  });
}
