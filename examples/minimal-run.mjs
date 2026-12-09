import { createOrchestrator } from "../src/orchestrator.mjs";
import { createDemoPorts } from "./fixtures.mjs";

const { ports, trace } = createDemoPorts();
const runtime = createOrchestrator(ports);
const result = await runtime.run(
  "Evaluate a proposed production change against the supplied policy.",
);

process.stdout.write(`${JSON.stringify({ result, trace }, null, 2)}\n`);
