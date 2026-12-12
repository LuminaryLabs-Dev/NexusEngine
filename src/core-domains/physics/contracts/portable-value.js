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
  if (!value || typeof value !== "object") return value;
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
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return [validationIssue(path, "object-required", "Value must be an object.")];
  }
  return [];
}

export function optionalText(value, path) {
  return value === undefined || value === null ? [] : requireText(value, path);
}

export function arrayRequired(value, path, { optional = false } = {}) {
  if (optional && value === undefined) return [];
  return Array.isArray(value)
    ? []
    : [validationIssue(path, "array-required", "Value must be an array.")];
}

export function optionalObject(value, path) {
  return value === undefined || value === null ? [] : objectRequired(value, path);
}
