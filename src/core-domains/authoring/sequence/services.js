import { createSequence } from "nexusengine/domains/runtime/sequence";
import {
  registerDocumentService,
} from "../contracts/services.js";
import {
  authoringError as error,
  canonical,
  freeze,
  hash,
  requireFields,
  requireInteger,
  requireText,
} from "../contracts/value.js";
export function normalizeAuthoringSequence(input) {
  const c = canonical(input);
  requireFields(c, ["before", "during", "after", "maxAttempts"], "sequence");
  c.maxAttempts = requireInteger(c.maxAttempts ?? 1, "attempt budget", 1, 16);
  const ids = new Set();
  let count = 0;
  for (const phase of ["before", "during", "after"]) {
    c[phase] ??= [];
    if (!Array.isArray(c[phase]))
      throw error("AUTHORING_INVALID_SEQUENCE", "Phases must be arrays.");
    for (const step of c[phase]) {
      requireFields(step, ["id", "operations"], "step");
      requireText(step.id, "step ID");
      if (ids.has(step.id))
        throw error("AUTHORING_INVALID_SEQUENCE", "Duplicate step ID.");
      ids.add(step.id);
      if (
        !Array.isArray(step.operations) ||
        !step.operations.length ||
        step.operations.length > 256
      )
        throw error(
          "AUTHORING_INVALID_SEQUENCE",
          "Each step needs 1–256 operations.",
        );
      for (const op of step.operations) {
        requireFields(op, ["id", "args"], "operation");
        requireText(op.id, "operation ID");
      }
      count++;
    }
  }
  if (!c.during.length || count > 256)
    throw error(
      "AUTHORING_INVALID_SEQUENCE",
      "A sequence needs a nonempty During and at most 256 total steps.",
    );
  return c;
}
function nodeId(runId, stepId) {
  return JSON.stringify([runId, stepId]);
}
export function createAuthoringSequenceExecution(
  project,
  definition,
  { runId, epoch = project.context().epoch } = {},
) {
  requireText(runId, "run ID");
  requireInteger(epoch, "epoch", 1);
  const c = normalizeAuthoringSequence(definition),
    available = new Set(project.tools().map((t) => t.id));
  for (const phase of ["before", "during", "after"])
    for (const step of c[phase])
      for (const op of step.operations)
        if (!available.has(op.id))
          throw error(
            "AUTHORING_OPERATION_MISSING",
            `Sequence operation ${op.id} is not installed.`,
          );
  const receipts = new Map(), stepMap = new Map(), steps = [];
  for (const phase of ["before", "during", "after"]) {
    for (const step of c[phase]) {
      if (step.id.startsWith("$"))
        throw error("AUTHORING_INVALID_SEQUENCE", "Step IDs beginning with $ are reserved.");
      const id = nodeId(runId, step.id);
      stepMap.set(id, step);
      steps.push({ id: "step" + steps.length, phase, use: "authoring.commit", bind: {} });
    }
  }
  const keys = [...stepMap.keys()];
  const activeKey = () => keys[Number(cursor.id?.slice(4))];
  const requestFor = id => freeze({
    requestId: "sequence:" + id, epoch, operations: stepMap.get(id).operations,
  });
  const sequence = createSequence({ resolve: id => ({
    id, version: "1", inputs: {}, outputs: { receipt: "object" },
    execute: () => ({ receipt: project.execute(requestFor(activeKey())) }),
  }) });
  const cursor = sequence.prepare({
    id: "Project", version: "1", flow: "Linear", inputs: {}, outputs: {}, steps,
  }).manual();
  const state = () => cursor.state;
  let released = false, failure;

  // Diagnostics read the live cursor. Project is the sole commit authority.
  function snapshot() {
    const index = keys.indexOf(activeKey());
    return canonical({
      runId, state: state(), released, definitionHash: hash(c),
      phase: steps[index]?.phase ?? null,
      active: stepMap.get(activeKey())?.id ?? null,
      receipts: [...receipts.values()], failure: failure ?? null,
    });
  }
  return Object.freeze({
    runId,
    definitionHash: hash(c),
    runtimeOwner: "n:runtime:sequence",
    status() {
      return freeze({
        runId,
        state: state(),
        released,
        active: released
          ? []
          : [...stepMap]
              .filter(([id]) => activeKey() === id)
              .map(([, step]) => step.id),
        receipts: [...receipts.values()],
      });
    },
    request(stepId) {
      const id = nodeId(runId, stepId);
      if (
        !stepMap.has(id) ||
        (!receipts.has(id) &&
          (released || activeKey() !== id))
      )
        throw error(
          "AUTHORING_SEQUENCE_TARGET",
          "Only the active step of this run can execute.",
        );
      return requestFor(id);
    },
    acknowledge(stepId, receipt) {
      const id = nodeId(runId, stepId);
      if (receipts.has(id)) {
        if (hash(receipts.get(id)) !== hash(receipt))
          throw error(
            "AUTHORING_SEQUENCE_RECEIPT",
            "Receipt differs from the acknowledged result.",
          );
        return receipts.get(id);
      }
      const request = this.request(stepId),
        recorded = project.getReceipt(request.requestId);
      if (
        !recorded ||
        hash(recorded) !== hash(receipt) ||
        recorded.requestHash !== hash({ ...request, action: "execute" })
      )
        throw error(
          "AUTHORING_SEQUENCE_RECEIPT",
          "Acknowledgement requires the actual committed Project receipt.",
        );
      receipts.set(id, recorded);
      cursor.acknowledge();
      released = state() === "finished";
      return recorded;
    },
    fail(stepId, cause) {
      const id = nodeId(runId, stepId);
      if (released || activeKey() !== id)
        throw error(
          "AUTHORING_SEQUENCE_TARGET",
          "Failure must target the active step.",
        );
      failure = { id, error: {
        code: cause.code ?? "AUTHORING_SEQUENCE_FAILED",
        message: cause.message,
      } };
      cursor.fail(cause);
      released = true;
      return this.status();
    },
    advance(stepId) {
      this.request(stepId);
      const prior = receipts.get(nodeId(runId, stepId));
      if (prior) return prior;
      try {
        return this.acknowledge(stepId, cursor.execute().receipt);
      } catch (cause) {
        this.fail(stepId, cause);
        throw cause;
      }
    },
    cancel() {
      if (!released) {
        cursor.cancel();
        released = true;
      }
      return this.status();
    },
    tick() {
      return this.status();
    },
    snapshot,
    dispose() {
      if (!released) this.cancel();
      return this.status();
    },
  });
}
export function installAuthoringSequenceServices(project) {
  registerDocumentService(project, {
    kind: "sequence",
    normalize: normalizeAuthoringSequence,
    validateReferences(c) {
      const tools = new Set(project.tools().map((t) => t.id));
      for (const phase of ["before", "during", "after"])
        for (const step of c[phase])
          for (const op of step.operations)
            if (!tools.has(op.id))
              throw error(
                "AUTHORING_OPERATION_MISSING",
                `Unknown sequence operation ${op.id}.`,
              );
    },
    profile: "finite-before-during-after-linear-manual-advancement/1",
  });
  const runs = new Map();
  return {
    normalize: normalizeAuthoringSequence,
    createExecution: (definition, options) =>
      createAuthoringSequenceExecution(project, definition, options),
    start(id, options) {
      requireText(options?.runId, "run ID");
      const doc = project.getDocument(id);
      if (doc.kind !== "sequence")
        throw error("AUTHORING_DEPENDENCY_KIND", "Expected sequence.");
      const signature = hash({
        sourceHash: doc.hash,
        epoch: options.epoch ?? project.context().epoch,
      });
      const prior = runs.get(options.runId);
      if (prior) {
        if (prior.signature !== signature)
          throw error(
            "AUTHORING_REQUEST_CONFLICT",
            "Run ID has different source or epoch.",
          );
        return prior.execution;
      }
      if (runs.size >= 1000)
        throw error(
          "AUTHORING_SEQUENCE_CAPACITY",
          "Run receipt capacity reached; open a new host session.",
        );
      const execution = createAuthoringSequenceExecution(
        project,
        doc.content,
        options,
      );
      runs.set(options.runId, { signature, execution });
      return execution;
    },
    dispose() {
      for (const run of runs.values()) run.execution.dispose();
      runs.clear();
    },
  };
}
