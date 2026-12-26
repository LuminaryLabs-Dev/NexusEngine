export function finite(value, label, fallback) {
  if (value === undefined && fallback !== undefined) return fallback;
  const next = Number(value);
  if (!Number.isFinite(next)) throw new TypeError(`${label} must be finite.`);
  return next;
}

export function normalizeSignedZero(value) {
  if (Array.isArray(value)) return value.map(normalizeSignedZero);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.keys(value).sort().map((key) => [key, normalizeSignedZero(value[key])]));
  }
  return Object.is(value, -0) ? 0 : value;
}

export function rejectFields(value, allowedFields, label) {
  const allowed = new Set(allowedFields);
  const unknown = Object.keys(value).filter((key) => !allowed.has(key)).sort();
  if (unknown.length) throw new TypeError(`${label} contains unknown fields: ${unknown.join(", ")}.`);
}

export function booleanValue(value, label, fallback) {
  const next = value === undefined ? fallback : value;
  if (typeof next !== "boolean") throw new TypeError(`${label} must be boolean.`);
  return next;
}

export function requireInteger(value, label, { minimum = 0, maximum = Number.MAX_SAFE_INTEGER } = {}) {
  if (!Number.isSafeInteger(value) || value < minimum || value > maximum) {
    throw new TypeError(`${label} must be a safe integer from ${minimum} through ${maximum}.`);
  }
  return value;
}

export function requireNonemptyText(value, label) {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new TypeError(`${label} must be a non-empty string.`);
  }
  return value.trim();
}

export function requireNumber(value, label, { minimum = -Infinity, maximum = Infinity, exclusiveMinimum = false } = {}) {
  if (!Number.isFinite(value)) throw new TypeError(`${label} must be finite.`);
  if (exclusiveMinimum ? value <= minimum : value < minimum) {
    throw new TypeError(`${label} must be ${exclusiveMinimum ? "greater than" : "at least"} ${minimum}.`);
  }
  if (value > maximum) throw new TypeError(`${label} must be at most ${maximum}.`);
  return Object.is(value, -0) ? 0 : value;
}

export function finiteVector(value = {}, label = "vector", fallback = {}) {
  return {
    x: finite(value.x, `${label}.x`, fallback.x ?? 0),
    y: finite(value.y, `${label}.y`, fallback.y ?? 0),
    z: finite(value.z, `${label}.z`, fallback.z ?? 0)
  };
}

export function normalizeSchema(value, expected, label) {
  const normalized = value ?? expected;
  if (normalized !== expected) throw new TypeError(`${label}.schema must equal ${expected}.`);
  return normalized;
}

export function enumOrDefault(value, allowed, fallback, label) {
  const normalized = value ?? fallback;
  if (!allowed.includes(normalized)) throw new TypeError(`${label} must be one of ${allowed.join(", ")}.`);
  return normalized;
}

export function positiveInteger(value, fallback, label) {
  const number = Number(value ?? fallback);
  if (!Number.isInteger(number) || number < 1) throw new TypeError(`${label} must be a positive integer.`);
  return number;
}

export function requireMinimumInteger(value, label, { minimum = 0 } = {}) {
  if (!Number.isSafeInteger(value) || value < minimum) {
    throw new TypeError(`${label} must be a safe integer of at least ${minimum}.`);
  }
  return value;
}

export function text(value, fallback, label) {
  const next = String(value ?? fallback ?? "").trim();
  if (!next) throw new TypeError(`${label} requires a non-empty value.`);
  return next;
}

export function uniqueTextList(value = [], label = "value") {
  const source = value == null ? [] : Array.isArray(value) ? value : [value];
  return Array.from(new Set(source.map((entry) => text(entry, null, label))));
}

export function normalizeError(error) {
  if (error == null) return null;
  if (error instanceof Error) return { name: error.name, message: error.message };
  if (typeof error === "object") return structuredClone(error);
  return { name: "Error", message: String(error) };
}

// Only look up capabilities installed on the public namespace.
export function requireCapability(engine, name, reason, method) {
  const api = engine.n?.[name];
  if (!api || (method && typeof api[method] !== "function")) {
    const suffix = method ? ` with ${method}()` : "";
    throw new Error(`${reason} public capability ${name}${suffix}.`);
  }
  return api;
}

export function clamp(value, minimum, maximum) {
  return Math.max(minimum, Math.min(maximum, value));
}
