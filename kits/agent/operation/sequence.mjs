import { readFileSync } from "node:fs";
import { createSequence, parseNexusDocument } from "nexusengine/domains/runtime/sequence";
import { runAgentLoop } from "../../../src/core-domains/agent/loop/runner.js";
import { operationRequestHash as hash } from "../../../src/foundation/idempotency-ledger.js";
import { createAgentOperation } from "./index.mjs";

const disciplines = new Map([
  ["basic", "select"], ["design", "planLayout"], ["art", "directArt"],
  ["interaction", "planMotion"], ["craft", "judgeFit"],
]);
const reviewProfile = {
  id: "reviewChoice", version: 1,
  questions: [{ id: "verdict", type: "choice", options: ["accept", "revise", "unresolved"],
    instructions: "Accept a fitting candidate. Revise only for a concrete conflict with context. Mark unresolved if required evidence is unavailable." }],
};

export function loadAgents() {
  return new Map([...disciplines.keys()].map(id => {
    const text = readFileSync(new URL("../agents/" + id + ".nexus", import.meta.url), "utf8");
    return [id, parseNexusDocument(text)];
  }));
}

export function agentStepResolver(host) {
  const agents = loadAgents();
  return (step, producer) => {
    if (!Object.hasOwn(step, "agent") && !Object.hasOwn(step, "profile")) return;
    const selected = step.agent;
    if (!selected || !agents.has(selected.id) || selected.version !== agents.get(selected.id).version)
      throw Error("Unknown agent or version for " + step.id);
    const role = agents.get(host.basic ? "basic" : selected.id);
    const { instructions, maxIterations, maxModelCalls } = role.agent;
    if (!Number.isSafeInteger(maxIterations) || maxIterations < 1 || maxIterations > 2 ||
        !Number.isSafeInteger(maxModelCalls) || maxModelCalls < 1 || maxModelCalls > 4)
      throw Error("Invalid agent limits");
    const limits = {
      maxSteps: maxIterations + 1, maxModelCalls: Math.min(host.maxCalls, maxModelCalls),
      maxTokens: host.maxTokens, maxWallTimeMs: host.timeoutMs,
    };
    const inputs = step.inputs ?? Object.fromEntries(Object.keys(step.bind).map(k => [k, "string"]));
    const operation = { id: step.use, version: step.version, profile: step.profile, inputs };
    const { outputs } = createAgentOperation(operation, host);
    const fingerprint = hash({ operation, role, provider: host.provider, binding: host.binding, producer: producer.id });
    // A pass has its own composition instance, so concurrent slots never share state.
    function composition(classify) {
      const internal = new Map();
      internal.set(disciplines.get(role.id), {
        inputs: { request: "object" }, execute: async ({ request }) =>
          ({ result: await classify(step.profile, request) }),
      });
      if (role.id !== "basic") internal.set("reviewChoice", {
        inputs: { request: "object", candidate: "object" },
        async execute({ request, candidate }) {
          const { verdict } = await classify(reviewProfile, { ...request, candidate, questions: step.profile.questions });
          return { result: { candidate, verdict } };
        },
      });
      return createSequence({ resolve: id => {
        const provider = internal.get(id);
        if (!provider) throw Error("Unsupported role capability " + id);
        return { ...provider, id, version: "1", outputs: { result: "object" } };
      } }).prepare(role);
    }
    composition(); // Compile all role ports before the first inference.
    return {
      id: step.use, version: step.version, inputs, outputs, fingerprint, revision: hash({ composition: String(composition), reviewProfile }), pure: false,
      internalSteps: role.steps.length + 1,
      internalInvocations: maxIterations * (1 + role.steps.length),
      async execute(state, { path, signal, call }) {
        const key = hash({ path, fingerprint, state });
        const entry = host.slot(key, path, role.id);
        async function pass(iteration, prior, accountUsage) {
          const session = composition(async (profile, context) => {
            const op = createAgentOperation({ ...operation, profile, inputs: { context: "object" } },
              host.forPass(entry, limits, accountUsage));
            return call(op, { context }, key + "/" + iteration + "/" + profile.id);
          });
          const result = await session.run({ request: { instructions, state, prior } }, { signal });
          return result.result;
        }
        if (role.id === "basic") return pass(1, null);
        // Only a complete, persisted pass can advance the loop. Re-entering a
        // partially completed pass reads retained decisions before any fresh call.
        const loop = await runAgentLoop({
          loopId: key, agentId: role.id, goalRef: host.binding.goalRef, signal, limits,
          memory: { iteration: 0, prior: null },
          checkpoint: checkpoint => host.checkpoint(entry, checkpoint),
          observe: async () => ({}),
          decide: async ({ memory }) => ({
            decision: { action: memory.accepted ? "finish" : "pass" },
            usage: { modelCalls: 0, tokens: 0 },
          }),
          execute: async ({ memory, accountUsage }) => {
            const iteration = memory.iteration + 1;
            const { candidate, verdict } = await pass(iteration, memory.prior, accountUsage);
            const accepted = verdict === "accept";
            const ok = accepted || (verdict === "revise" && iteration < maxIterations);
            return { ok, receiptRef: hash({ key, iteration, candidate, verdict }),
              memoryPatch: { set: { iteration, accepted, candidate, prior: { candidate, verdict } } } };
          },
          verify: async ({ memory }) => ({ ok: memory.accepted === true, receiptRef: hash({ key, memory }) }),
        });
        if (loop.state.status !== "completed")
          throw Error(path + ": " + (loop.steps.at(-1)?.output?.error ?? "decision unresolved"));
        return loop.memory.candidate;
      },
    };
  };
}
