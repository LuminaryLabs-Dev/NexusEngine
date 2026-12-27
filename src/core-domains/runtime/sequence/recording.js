import { createStateDigestService } from "../data/kits/data-kit/services.js";
import { sha256Integrity } from "../../../foundation/sha256.js";

const digest = createStateDigestService();
export const canonical = digest.canonical;
export const fingerprint = value => sha256Integrity(canonical(value));
const oldDigest = value => digest.digest(value).digest;
const schema = "nexusengine.sequence/2";
const prior = "nexusengine.sequence/1";
const historical = "nexusengine.production/1";

export function requireRecordable(identity) {
  if (!identity.fingerprint)
    throw TypeError("An opaque operation requires a provider fingerprint: " + identity.id);
  identity.children?.forEach(requireRecordable);
}

// Version 1 locked the provider's declared identity only. Reconstruct exactly
// that historical data shape, exclusively for versioned saves and receipts.
export function priorIdentity(identity) {
  const { declaredFingerprint = null, ...old } = identity;
  old.fingerprint = declaredFingerprint;
  if (old.children) old.children = old.children.map(priorIdentity);
  return old;
}

export function recordExecution(plan, inputs, outputs, trace) {
  const { identity, source, context } = plan;
  const body = structuredClone({
    schema, id: identity.id, version: identity.version,
    lock: fingerprint(identity), definition: source, context,
    dependencies: identity.children, inputs, output: fingerprint(outputs), trace,
  });
  return { outputs, receipt: { ...body, digest: fingerprint(body) }, trace: body.trace };
}

export function readReceipt(record) {
  if (!record || ![schema, prior, historical].includes(record.schema))
    throw TypeError("Unknown execution receipt");
  const { digest: expected, ...body } = structuredClone(record);
  const hash = body.schema === schema ? fingerprint : oldDigest;
  if (typeof expected !== "string" || hash(body) !== expected)
    throw Error("Invalid execution receipt integrity");
  return body;
}

// Only host-supplied pairs of exact reviewed locks can admit a prior build.
// Never take migration authority from an authored document or its receipt.
export function matchesLock(identity, lock, legacy, migrations=[]) {
  if (!legacy) {
    const current=fingerprint(identity);
    return current===lock || migrations.some(m=>m.from===lock && m.to===current);
  }
  const old = priorIdentity(identity);
  if (oldDigest(old) === lock) return true;
  return old.definition && old.definition.kind === undefined &&
    oldDigest({ ...old, definition: { ...old.definition, kind: "producer" } }) === lock;
}

export async function replay(session, record, body = readReceipt(record), migrations=[]) {
  const identity = session.identity;
  const legacy = body.schema !== schema;
  const migrated=!legacy && fingerprint(identity)!==body.lock;
  if (migrated && !matchesLock(identity,body.lock,false,migrations))
    throw Error("Incompatible execution receipt (dependency or context drift)");
  const expected=migrated?{...identity,children:body.dependencies}:identity;
  if(migrated){
    // Rebuild the old identity using the original resolved dependencies.
    expected.fingerprint=fingerprint({definition:identity.definition,dependencies:body.dependencies.map(d=>d.fingerprint)});
    if(fingerprint(expected)!==body.lock)throw Error("Incompatible migration identity");
  }
  if (body.id !== identity.id || body.version !== identity.version ||
      (legacy && !matchesLock(identity,body.lock,true,migrations)) ||
      (body.schema !== historical && canonical(body.dependencies) !==
        canonical((legacy ? priorIdentity(identity) : expected).children)))
    throw Error("Incompatible execution receipt (dependency or context drift)");
  const result = await session.run(body.inputs, { force: true, record: true });
  const actual = legacy ? oldDigest(result.outputs) : result.receipt.output;
  if (actual !== body.output) throw Error("Execution drift");
  return { ...result, receipt: structuredClone(record) };
}

// Commit state only when an entire step has succeeded.
export function evolving(session, initial, port = "state") {
  const { inputs, outputs } = session.identity.definition;
  if (!Object.hasOwn(inputs, port) || !Object.hasOwn(outputs, port) || inputs[port] !== outputs[port])
    throw TypeError("Incompatible state ports");
  let value = structuredClone(initial), busy = false;
  const read = () => structuredClone(value);
  return Object.freeze({
    read,
    async step(values = {}, options = {}) {
      if (busy || Object.hasOwn(values, port)) throw Error("Busy or overridden state");
      busy = true;
      try {
        const result = await session.run({ ...values, [port]: read() }, { ...options, record: true });
        value = structuredClone(result.outputs[port]);
        return result;
      } finally {
        busy = false;
      }
    },
  });
}
