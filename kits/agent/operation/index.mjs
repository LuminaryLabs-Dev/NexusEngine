import { createDecisionRequest, validateDecisionJudgment } from "nexusengine/domains/agent/decision";
import { createClassificationInferenceRequest, executeInference } from "nexusengine/domains/inference";
import { operationRequestHash } from "../../../src/foundation/idempotency-ledger.js";

// Register the returned capability with the ordinary Factory resolver.
export function createAgentOperation(definition, host) {
  const { id, version, inputs, profile, revision = 1 } = structuredClone(definition);
  const { decision, binding, modelId, replayOnly = false, inference, onInference } = host;
  if (!decision?.read || !decision.record || !modelId || !Number.isSafeInteger(revision) || revision < 1)
    throw new TypeError("Agent operation requires a decision store, model ID and positive revision");

  const template = createDecisionRequest({ id, profile, binding });
  const questions = Object.fromEntries(template.profile.questions.map(q => [q.id, q]));
  const outputs = Object.fromEntries(template.profile.questions.map(q => [
    q.id, q.type === "choice" ? "string" : "number",
  ]));
  const fingerprint = operationRequestHash({
    id, version, inputs, profile: template.profile, binding: template.binding, modelId, revision,
  });

  async function generate(request, signal) {
    const classification = createClassificationInferenceRequest({
      id: request.id, modelId, state: request.state, questions,
      profileVersion: template.profile.version,
    });
    const result = await executeInference({ ...inference, request: classification, signal });
    await onInference?.(structuredClone(result));
    if (result.status !== "ok" || !result.usageComplete) {
      const error = new Error(result.status === "ok" ? "Incomplete inference usage" : "Inference " + result.status);
      error.receipt = result;
      throw error;
    }
    return decision.record(request, {
      requestId: request.id, requestHash: request.requestHash, binding: request.binding,
      status: result.output?.status, answers: result.output?.answers,
      receiptRef: result.receiptRef ?? result.traceId,
      provenance: { modelId, providerId: result.providerId, deploymentId: result.deploymentId },
      usage: result.usage,
    });
  }

  return {
    id, version, inputs, outputs, fingerprint, pure: false,
    async execute(state, { path = id, signal } = {}) {
      signal?.throwIfAborted();
      const key = operationRequestHash({ fingerprint, path, state });
      const request = createDecisionRequest({
        id: key, profile: template.profile, binding: template.binding, state,
      });
      let record = decision.read(key);
      if (!record) {
        if (replayOnly) throw new Error("Missing retained decision for " + path);
        record = await generate(request, signal);
        await host.onRecord?.(record);
      }
      signal?.throwIfAborted();
      const judgment = validateDecisionJudgment(request, record.judgment);
      if (judgment.status !== "answered")
        throw new Error("Unresolved decision at " + path + ": " + judgment.status);
      return Object.fromEntries(Object.entries(judgment.answers).map(([name, answer]) => [name, answer.value]));
    },
  };
}
