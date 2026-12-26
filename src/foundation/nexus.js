import { operationRequestHash } from "./idempotency-ledger.js";

// Data only. Executable functions can enter a composition only via an installed
// kit or a trusted resolver. Namespaces apply to operation IDs, never port paths.
// Object and text inputs share the same declarative boundary. Keep old
// document metadata in the identity so existing receipt locks remain valid.
export function parseNexusDocument(source) {
  const text = typeof source === "string" ? source : JSON.stringify(source, (key, value) => {
    if (typeof value === "function" || typeof value === "symbol" ||
        (typeof value === "number" && !Number.isFinite(value)))
      throw TypeError("Unsupported document value " + key);
    return value;
  });
  if (typeof text !== "string" || text.length > 2_000_000)
    throw TypeError("Expected a bounded Nexus document");
  const doc = JSON.parse(text, (key, value) => {
    if (["__proto__", "prototype", "constructor", "execute"].includes(key))
      throw TypeError("Unsupported document field " + key);
    return value;
  });
  if (!Array.isArray(doc?.steps) || (doc.kind !== undefined && doc.kind !== "producer"))
    throw TypeError("Expected a Nexus composition");
  return doc;
}

export function isOperationId(id) {
  return typeof id === "string" && id.length <= 256 &&
    id.split(".").every(part => /^[A-Za-z][\w-]*$/.test(part) &&
      part !== "prototype" && !Object.hasOwn(Object.prototype, part));
}

const types = new Set(["number", "integer", "string", "boolean", "array", "object", "vector3", "handle"]);
export const isPortType = type => types.has(type);
export const isTypeParameter = type => typeof type === "string" && /^\$[A-Za-z]\w*$/.test(type);

export const check = (ok, message) => {
  if (!ok) throw new TypeError(message);
};
export const portName = (id) =>
  check(
    typeof id === "string" &&
      /^[A-Za-z][\w-]*$/.test(id) &&
      !Object.hasOwn(Object.prototype, id),
    "Invalid identifier " + id,
  );
export function ports(schema, values) {
  check(
    values && typeof values === "object" && !Array.isArray(values),
    "Expected port object",
  );
  for (const key of Object.keys(values))
    check(Object.hasOwn(schema, key), "Unknown port " + key);
  for (const [key, type] of Object.entries(schema)) {
    const value = values[key];
    check(
      Object.hasOwn(values, key) &&
        (type === "vector3"
          ? Array.isArray(value) && value.length === 3 && [...value].every(Number.isFinite)
          : type === "handle"
          ? typeof value?.id === "string" && value.id.length > 0
          : type === "array"
          ? Array.isArray(value)
          : type === "number"
            ? Number.isFinite(value)
            : type === "integer"
              ? Number.isSafeInteger(value)
              : type === "object"
                ? value !== null &&
                  typeof value === "object" &&
                  !Array.isArray(value)
                : typeof value === type),
      "Invalid " + type + " input or output " + key,
    );
  }
  return values;
}

// A version or a provider-supplied fingerprint alone cannot identify the code.
// Keep function text out of receipts. Providers declare captured data and
// external dependencies through fingerprint, revision or a kit content stamp.
export function operationFingerprint(op) {
  const code = {};
  for (const key of ["execute", "schedule", "validateConfig", "play"]) {
    if (typeof op[key] !== "function") continue;
    const source = Function.prototype.toString.call(op[key]);
    if (/\{\s*\[native code\]\s*\}$/.test(source) &&
        !op.fingerprint && !op.revision && !op.kitFingerprint) return null;
    code[key] = source;
  }
  const players = op.players?.map(operationFingerprint) ?? [];
  if (players.includes(null)) return null;
  return operationRequestHash({
    id: op.id, version: op.version, owner: op.owner ?? null, code,
    kit: op.kitFingerprint ?? null, kitVersion: op.kitVersion ?? null,
    declared: op.fingerprint ?? null, revision: op.revision ?? null,
    inputs: op.inputs, optionalInputs: op.optionalInputs ?? {}, outputs: op.outputs,
    pure: op.pure === true, effect: op.effect ?? null, players,
  });
}

function validatePorts(op) {
  for (const key of Object.keys(op.optionalInputs ?? {}))
    if (Object.hasOwn(op.inputs, key)) throw TypeError("Repeated port " + key);
  const parameters = new Set(Object.values(op.inputs).filter(isTypeParameter));
  for (const schema of [op.inputs, op.optionalInputs ?? {}, op.outputs]) {
    if (typeof schema !== "object" || Array.isArray(schema))
      throw TypeError("Invalid operation schema " + op.id);
    for (const [name, type] of Object.entries(schema))
      if (!isOperationId(name) || name.includes(".") || !(isPortType(type) || parameters.has(type)))
        throw TypeError("Invalid operation port " + op.id + "." + name);
  }
}

const registries = new WeakMap();

export function operationsFor(engine) {
  if (registries.has(engine)) return registries.get(engine);
  const providers = new Map();
  const effects = new Map();
  const api = Object.freeze({
    // Stage all registrations before the installer mutates the world.
    prepare(kit, kitFingerprint) {
      const staged = new Map(), players = new Map();
      for (const op of kit.operations ?? []) {
        if (!isOperationId(op.id) || typeof op.version !== "string" || !op.version ||
            typeof op.execute !== "function" || !op.inputs || !op.outputs ||
            providers.has(op.id) || staged.has(op.id))
          throw TypeError("Invalid or duplicate operation " + op.id);
        validatePorts(op);
        if (op.effect !== undefined) {
          if (!isOperationId(op.effect) || typeof op.play !== "function" ||
              players.has(op.effect) || effects.has(op.effect))
            throw TypeError("Invalid or duplicate effect " + op.effect);
          players.set(op.effect, op.play);
        }
        staged.set(op.id, Object.freeze({
          ...op, owner: kit.id, kitFingerprint, kitVersion: kit.metadata?.version,
          inputs: Object.freeze({ ...op.inputs }),
          optionalInputs: Object.freeze({ ...op.optionalInputs }),
          outputs: Object.freeze({ ...op.outputs }),
        }));
      }
      return () => {
        for (const [id, op] of staged) providers.set(id, op);
        for (const [kind, play] of players) effects.set(kind, play);
      };
    },
    resolve(id) {
      const op = providers.get(id);
      // Playback can select any installed player at run time. Pin the available
      // implementations at preparation, independently of installation order.
      if (!op?.usesEffects) return op;
      const players = [...providers.values()].filter(item => item.effect)
        .sort((a, b) => a.effect < b.effect ? -1 : 1);
      return { ...op, players };
    },
    discover: () => Array.from(providers.values(), ({ id, version, owner, inputs, optionalInputs, outputs, effect }) =>
      ({ id, version, owner, inputs: { ...inputs }, ...(Object.keys(optionalInputs).length && { optionalInputs: { ...optionalInputs } }), outputs: { ...outputs }, ...(effect && {effect}) })),
    play(effect, target, context) {
      const kind = effect.kind ?? (effect.emitters ? "particles" : undefined);
      const player = effects.get(kind);
      if (!player) throw TypeError("Unregistered effect " + kind);
      return player(effect, target, context);
    },
  });
  registries.set(engine, api);
  return api;
}
