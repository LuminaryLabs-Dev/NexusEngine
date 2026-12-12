import {
  inspectPortableValue, validationIssue, requireText, rejectUnknownKeys,
  nonnegativeInteger, exactSchema, schemaResult, assertSchema
} from "../../../foundation/portable-value.js";
export {
  inspectPortableValue, validationIssue, requireText, rejectUnknownKeys,
  nonnegativeInteger, exactSchema, schemaResult, assertSchema
};

function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (!value || typeof value !== "object") return Object.is(value, -0) ? 0 : value;
  return Object.fromEntries(Object.keys(value).sort().map((key) => [key, canonicalize(value[key])]));
}

export function canonicalizePortableValue(value, path = "$") {
  const errors = inspectPortableValue(value, path);
  if (errors.length) {
    const failure = new TypeError(`Invalid portable value: ${errors.map((entry) => `${entry.path}:${entry.code}`).join(", ")}.`);
    failure.issues = errors;
    throw failure;
  }
  return canonicalize(value);
}

export function objectRequired(value, path = "$") {
  return value && typeof value === "object" && !Array.isArray(value)
    ? []
    : [validationIssue(path, "object-required", "Value must be an object.")];
}

export function optionalObject(value, path) {
  return value === undefined || value === null ? [] : objectRequired(value, path);
}

export function optionalText(value, path) {
  return value === undefined || value === null ? [] : requireText(value, path);
}

export function nonnegativeFinite(value, path, { optional = false } = {}) {
  if (optional && value === undefined) return [];
  return Number.isFinite(value) && value >= 0
    ? []
    : [validationIssue(path, "nonnegative-finite-number-required", "Value must be a finite nonnegative number.")];
}

export function optionalBoolean(value, path) {
  return value === undefined || typeof value === "boolean"
    ? []
    : [validationIssue(path, "boolean-required", "Value must be boolean when present.")];
}

export function oneOf(value, allowed, path, { optional = false } = {}) {
  if (optional && value === undefined) return [];
  return allowed.includes(value)
    ? []
    : [validationIssue(path, "unsupported-value", `Value must be one of: ${allowed.join(", ")}.`)];
}

export function stringArray(value, path, { optional = false, minimum = 0 } = {}) {
  if (optional && value === undefined) return [];
  if (!Array.isArray(value)) return [validationIssue(path, "array-required", "Value must be an array.")];
  const errors = [];
  if (value.length < minimum) errors.push(validationIssue(path, "array-too-short", `Value must contain at least ${minimum} item(s).`));
  const seen = new Set();
  value.forEach((entry, index) => {
    errors.push(...requireText(entry, `${path}[${index}]`));
    if (typeof entry !== "string" || !entry.trim()) return;
    const normalized = entry.trim();
    if (seen.has(normalized)) errors.push(validationIssue(`${path}[${index}]`, "duplicate-value", "Value must not contain duplicate strings."));
    seen.add(normalized);
  });
  return errors;
}

export function objectArray(value, path, { optional = false } = {}) {
  if (optional && value === undefined) return [];
  if (!Array.isArray(value)) return [validationIssue(path, "array-required", "Value must be an array.")];
  return value.flatMap((entry, index) => objectRequired(entry, `${path}[${index}]`));
}

export function normalizeTextArray(value = [], { sort = false } = {}) {
  const normalized = value.map((entry) => entry.trim());
  return sort ? normalized.sort() : normalized;
}
