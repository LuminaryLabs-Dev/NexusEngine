import { canonicalPortable, requireObject, optionalText, requireText, rejectUnknownFields } from "../../../foundation/lifecycle-contracts.js";
export {
  canonicalPortable,
  requireObject,
  optionalText,
  requireNonnegativeInteger,
  normalizeOperationCommand,
  normalizeFailure,
  normalizeLifecycleState,
  requirePhase,
  derivedOperationId,
  samePortableValue,
  rollbackSnapshots,
  requireText,
  rejectUnknownFields
} from "../../../foundation/lifecycle-contracts.js";

export function requireFiniteNumber(value, label, { minimum = -Infinity, exclusiveMinimum = false } = {}) {
  if (!Number.isFinite(value)) throw new TypeError(`${label} must be finite.`);
  if (exclusiveMinimum ? value <= minimum : value < minimum) {
    const comparison = exclusiveMinimum ? "greater than" : "at least";
    throw new TypeError(`${label} must be ${comparison} ${minimum}.`);
  }
  return value;
}

export function requirePositiveInteger(value, label) {
  if (!Number.isInteger(value) || value <= 0) {
    throw new TypeError(`${label} must be a positive integer.`);
  }
  return value;
}

export function normalizeProviderReceipt(value, { ready } = {}) {
  requireObject(value, "providerReceipt");
  rejectUnknownFields(value, ["schema", "providerId", "providerVersion", "ready", "details"], "providerReceipt");
  const normalized = canonicalPortable(value, "providerReceipt");
  normalized.schema = normalized.schema ?? "nexusengine.physics-provider-readiness/1";
  if (normalized.schema !== "nexusengine.physics-provider-readiness/1") {
    throw new TypeError("providerReceipt.schema is unsupported.");
  }
  normalized.providerId = requireText(normalized.providerId, "providerReceipt.providerId");
  normalized.providerVersion = optionalText(normalized.providerVersion, "providerReceipt.providerVersion");
  if (typeof normalized.ready !== "boolean") throw new TypeError("providerReceipt.ready must be boolean.");
  if (ready !== undefined && normalized.ready !== ready) {
    throw new TypeError(`providerReceipt.ready must be ${ready}.`);
  }
  normalized.details = canonicalPortable(normalized.details ?? {}, "providerReceipt.details");
  return normalized;
}
