import { readFile } from "node:fs/promises";
import { createEngine } from "nexusengine";
import { createAgentKit, createAgentDecisionKit } from "nexusengine/domains/agent";
import { createFactoryService } from "nexusengine/domains/factory";
import { createInferenceProviderPool } from "nexusengine/domains/inference";
import { operationRequestHash as hash } from "../../../src/foundation/idempotency-ledger.js";
import { createClassificationAdapter } from "../loop-host/providers/classification.mjs";
import { agentStepResolver } from "../operation/sequence.mjs";

const example = new URL("../../../examples/factories/cinematic.nexus", import.meta.url);

export async function runFactory({ input, storage, inside, signal, budgets }) {
  if (!input.runId?.trim()) throw Error("Factory runId required");
  const text = await readFile(input.file ? await inside(input.file) : example, "utf8");
  const modelId = process.env.NEXUS_AGENT_MODEL || "qwen/qwen4-35b-a3b";
  const endpoint = process.env.NEXUS_AGENT_ENDPOINT;
  const replayOnly = input.replay === true;
  const basic = input.basic === true;
  if (!endpoint && !replayOnly) throw Error("Set NEXUS_AGENT_ENDPOINT on the host");
  const provider = { modelId, endpointHash: endpoint ? hash(endpoint) : null };
  const binding = { goalRef: input.runId, goalVersion: 1, sourceRevision: hash(text) };
  const file = "factory-" + hash(input.runId).slice(7) + ".json";
  const values = input.inputs;
  const source = hash({ binding, values, basic });
  let state;
  try {
    state = storage.read(file);
    if (state.source !== source || modelId !== state.provider.modelId ||
        (endpoint && provider.endpointHash !== state.provider.endpointHash))
      throw Error("Factory input, document or provider changed. Use a new runId.");
    if (Object.keys(state.pending).length) throw Error("Uncertain inference. Reconcile pending requests before continuing.");
  } catch (error) {
    if (error.code !== "ENOENT" || replayOnly) throw error;
    state = { source, provider, slots: {}, pending: {}, calls: 0, tokens: 0, attempts: [], elapsedMs: 0 };
  }
  if (replayOnly && !state.receipt) throw Error("Missing production receipt");
  const started = Date.now();
  const previous = state.elapsedMs;
  const elapsed = () => previous + Date.now() - started;
  const maxCalls = budgets.maxModelCalls ?? 100;
  const maxTokens = budgets.maxTokens ?? 100000;
  const timeoutMs = budgets.maxWallTimeMs ?? 1800000;
  const decision = createEngine({ kits: [createAgentKit(), createAgentDecisionKit()] }).n.decision;
  if (state.snapshot) decision.loadSnapshot(state.snapshot);
  function save() {
    if (replayOnly) return;
    state.elapsedMs = elapsed();
    storage.write(file, state);
  }
  const pool = createInferenceProviderPool({
    providers: [{ id: "host", protocol: "openai-compatible" }],
    instances: [{ id: "classification", providerId: "host", baseUrl: endpoint, models: [modelId],
      free: true, capacity: 1, capabilities: ["classification"] }],
  });
  const adapter = replayOnly ? null : createClassificationAdapter(endpoint);
  // Serialize access to the single local model even for independent sequence branches.
  let queue = Promise.resolve();
  let failure;
  const host = {
    binding, modelId, decision, provider: state.provider, basic, replayOnly, maxCalls, maxTokens, timeoutMs,
    slot(key, path, agent) {
      return state.slots[key] ??= { path, agent, calls: 0 };
    },
    checkpoint(entry, checkpoint) {
      if (!replayOnly) { entry.checkpoint = checkpoint; save(); }
    },
    forPass(entry, limits, accountUsage) {
      return {
        decision, modelId, binding, replayOnly,
        onRecord(record) {
          state.snapshot = decision.getSnapshot();
          delete state.pending[record.request.id];
          save();
        },
        inference: { pool, maxAttempts: 1, timeoutMs: Math.max(1, timeoutMs - elapsed()), adapter: {
          async infer(args) {
            const id = args.request.id;
            args.signal.throwIfAborted();
            if (state.calls >= maxCalls || entry.calls >= limits.maxModelCalls ||
                state.tokens >= maxTokens || elapsed() >= timeoutMs) throw Error("Factory budget exhausted");
            args.request = { ...args.request, tokenBudget: Math.min(1536, maxTokens - state.tokens) };
            state.pending[id] = entry.path;
            state.calls++;
            entry.calls++;
            save();
            return adapter.infer(args);
          },
        } },
        async onInference(result) {
          const tokens = result.usage?.total_tokens ?? 0;
          state.tokens += tokens;
          state.attempts.push({ id: result.requestId, path: entry.path, status: result.status, tokens });
          save();
          await accountUsage?.({ modelCalls: result.attempts.length, tokens }, true);
          if (state.tokens > maxTokens || elapsed() > timeoutMs) throw Error("Factory budget exhausted");
        },
      };
    },
  };
  const resolve = agentStepResolver(host);
  const factory = createFactoryService(() => undefined, {
    resolveStep(step, producer) {
      const operation = resolve(step, producer);
      return { ...operation, execute(values, context) {
        const task = queue.then(async () => {
          if (failure) throw failure;
          context.signal.throwIfAborted();
          if (signal?.aborted) throw signal.reason;
          return operation.execute(values, context);
        });
        queue = task.catch(error => { failure = error; });
        return task;
      } };
    },
  });
  const session = factory.openDocument(text);
  const lock = hash(session.identity);
  if (state.lock && state.lock !== lock) throw Error("Resolved factory changed. Use a new runId.");
  state.lock = lock;
  save();
  const cancel = () => session.cancel();
  signal?.throwIfAborted();
  signal?.addEventListener("abort", cancel, { once: true });
  try {
    const result = replayOnly ? await session.reproduce(state.receipt) : await session.produce(values);
    state.receipt = result.receipt;
    save();
    return { ...result, file, replayOnly, modelId, calls: replayOnly ? 0 : state.calls,
      tokens: replayOnly ? 0 : state.tokens, elapsedMs: Date.now() - started,
      agents: Object.values(state.slots).map(({ path, agent, calls }) => ({ path, agent, calls })) };
  } finally {
    signal?.removeEventListener("abort", cancel);
    await queue;
  }
}
