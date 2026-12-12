import { stable as sortPortable } from "./stable-values.js";
import { requireNonemptyText as requireText, rejectFields as rejectUnknownFields } from "./contract-fields.js";
export { requireText, rejectUnknownFields };
import { cloneSerializableState } from "./serializable-state.js";

const COMMON_STATE_KEYS = Object.freeze([
  "id",
  "domain",
  "version",
  "config",
  "descriptors",
  "policies",
  "adapters",
  "metadata",
  "sequence",
  "lastEvent",
  "operationReceipts"
]);

export function canonicalPortable(value, label = "value") {
  try {
    return sortPortable(cloneSerializableState(value));
  } catch (error) {
    throw new TypeError(`${label} must be JSON-portable: ${error.message}`);
  }
}

export function requireObject(value, label) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new TypeError(`${label} must be an object.`);
  }
  return value;
}

export function optionalText(value, label, fallback = null) {
  return value === undefined || value === null ? fallback : requireText(value, label);
}

export function requireNonnegativeInteger(value, label) {
  if (!Number.isInteger(value) || value < 0) {
    throw new TypeError(`${label} must be a nonnegative integer.`);
  }
  return value;
}

export function normalizeOperationCommand(command, allowedFields, label) {
  requireObject(command, label);
  rejectUnknownFields(command, ["schema", "operationId", ...allowedFields], label);
  const normalized = canonicalPortable(command, label);
  normalized.operationId = requireText(normalized.operationId, `${label}.operationId`);
  return normalized;
}

export function normalizeSimpleInstallationCommand(command, label) {
  const normalized = normalizeOperationCommand(command, ["metadata"], label);
  normalized.metadata = canonicalPortable(normalized.metadata ?? {}, `${label}.metadata`);
  return normalized;
}

export function normalizeFailure(value) {
  requireObject(value, "failure");
  rejectUnknownFields(value, ["code", "message", "details"], "failure");
  const normalized = canonicalPortable(value, "failure");
  normalized.code = requireText(normalized.code, "failure.code");
  normalized.message = requireText(normalized.message, "failure.message");
  normalized.details = canonicalPortable(normalized.details ?? {}, "failure.details");
  return normalized;
}

export function normalizeLifecycleState(snapshot, { domain, fields, label, validate }) {
  requireObject(snapshot, label);
  rejectUnknownFields(snapshot, [...COMMON_STATE_KEYS, ...fields], label);
  const normalized = canonicalPortable(snapshot, label);
  if (normalized.domain !== domain) {
    throw new TypeError(`${label}.domain must equal ${domain}.`);
  }
  requireNonnegativeInteger(normalized.sequence, `${label}.sequence`);
  validate?.(normalized);
  return normalized;
}

export function requirePhase(value, phases, label = "phase") {
  if (!phases.includes(value)) {
    throw new TypeError(`${label} must be one of ${phases.join(", ")}.`);
  }
  return value;
}

export function derivedOperationId(operationId, suffix) {
  return `${requireText(operationId, "operationId")}:${requireText(suffix, "suffix")}`;
}

export function samePortableValue(left, right) {
  return JSON.stringify(canonicalPortable(left)) === JSON.stringify(canonicalPortable(right));
}

export function rollbackSnapshots(records) {
  for (const record of [...records].reverse()) {
    record.api.loadSnapshot(record.snapshot);
  }
}
