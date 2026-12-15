import { sha256Hex } from "../../foundation/sha256.js";
import { noiseOperations } from "./noise/operations.js";
import { fractalOperations } from "./fractal/operations.js";
import { distanceOperations } from "./distance/operations.js";
import { distortionOperations } from "./distortion/operations.js";
import { fieldOperations } from "./field/operations.js";
import { sampling } from "./sampling/operations.js";
import { check, coordinate, integer, only, record, vector } from "./validation.js";

export const spatialSchema = "nexus.spatial.expression/1";
const version = "1.0.0";
const families = { noise: noiseOperations, fractal: fractalOperations, distance: distanceOperations,
  distortion: distortionOperations, field: fieldOperations };
const catalog = new Map();
const ports = ["source", "other", "distortion", "components"];
const names = ["id", "version", "dimensions", "seed", "license", "parent"];
const validId = s => typeof s === "string" && /^[A-Za-z0-9][\w.:/-]{0,127}$/.test(s);
const validVersion = s => typeof s === "string" && /^\d+\.\d+\.\d+$/.test(s);
const live = new WeakSet();

function canonical(value, depth = 0) {
  check(depth < 64, "Excessive nesting or circular data");
  if (Array.isArray(value)) return Array.from(value, item => canonical(item, depth + 1));
  if (value && typeof value === "object") {
    record(value);
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key], depth + 1)]));
  }
  check(value === null || ["string", "boolean"].includes(typeof value) || Number.isFinite(value), "Non-portable spatial value");
  return Object.is(value, -0) ? 0 : value;
}
export const spatialDigest = data => sha256Hex(JSON.stringify(canonical(data)));

function freeze(data) {
  if (data && typeof data === "object" && !Object.isFrozen(data)) {
    Object.values(data).forEach(freeze);
    Object.freeze(data);
  }
  return data;
}
function identity(expression) {
  const {id, version, license} = expression.descriptor;
  return { id, version, license, hash: expression.hash };
}
function provenance(parent) {
  only(parent, ["id", "version", "license", "hash"]);
  check(validId(parent.id) && validVersion(parent.version) && typeof parent.license === "string"
    && /^[a-f0-9]{64}$/.test(parent.hash), "Invalid dependency identity");
  return parent;
}
function read(value) {
  if (live.has(value)) return value;
  return restore(value);
}

// Compile once into point evaluators. Only plain, normalized data enters the hash.
export function restore(value) {
  const data = canonical(typeof value === "string" ? JSON.parse(value) : value);
  only(data, ["schema", ...names, "nodes", "result", "output", "hash", "dependencies", "precision"]);
  check(data.schema === spatialSchema && validId(data.id) && validVersion(data.version), "Invalid spatial identity or schema");
  const d = integer(data.dimensions, 1, 4);
  integer(data.seed, 0, 0xffffffff);
  check(Array.isArray(data.nodes) && data.nodes.length && data.nodes.length <= 128, "Invalid node count");
  const byId = new Map(), active = new Set(), compiled = new Map(), nodes = [];
  for (const node of data.nodes) {
    only(node, ["id", "operation", "parameters", "version", "seed", ...ports]);
    check(validId(node.id) && !byId.has(node.id), "Invalid or duplicate node id");
    byId.set(node.id, node);
  }
  function visit(id) {
    if (compiled.has(id)) return compiled.get(id);
    check(!active.has(id), "Circular spatial dependency");
    active.add(id);
    const node = byId.get(id);
    check(node && catalog.has(node.operation) && node.version === version, "Missing operation, node or incompatible version");
    const spec = catalog.get(node.operation);
    check(spec.dimensions.includes(d), "Unsupported operation dimension");
    const inputs = {}, deps = [];
    const resolve = ref => {
      const entry = visit(ref);
      deps.push(entry);
      return entry;
    };
    for (const port of ports) {
      const expected = spec.inputs?.[port];
      if (!expected) { check(!Object.hasOwn(node, port), "Unexpected port " + port); continue; }
      if (port === "components") {
        check(Array.isArray(node.components) && node.components.length === d, "Incorrect component count");
        inputs.components = node.components.map(resolve);
        check(inputs.components.every(x => x.output === "scalar"), "Expected scalar components");
      } else {
        const child = inputs[port] = resolve(node[port]);
        check(expected === "any" || expected === child.output, "Invalid " + port + " output type");
      }
    }
    node.seed = integer(node.seed === undefined ? data.seed : node.seed, 0, 0xffffffff);
    const parameters = node.parameters === undefined ? {} : node.parameters;
    record(parameters);
    const entry = spec.compile(d, parameters, inputs, node.seed);
    node.parameters = entry.parameters;
    entry.output ??= "scalar";
    entry.depth = 1 + Math.max(0, ...deps.map(x => x.depth));
    entry.cost ??= 1 + deps.reduce((sum, x) => sum + x.cost, 0);
    check(entry.depth <= 32 && entry.cost <= 1000000, "Spatial evaluation budget exceeded");
    active.delete(id);
    nodes.push(node);
    compiled.set(id, entry);
    return entry;
  }
  const root = visit(data.result);
  check(nodes.length === data.nodes.length, "Unreachable spatial node");
  check(data.output === undefined || data.output === root.output, "Incorrect result type");
  check(data.precision === undefined || data.precision === "float64", "Unsupported precision");
  const dependencies = data.dependencies === undefined ? [] : data.dependencies;
  check(Array.isArray(dependencies) && dependencies.length <= 512, "Invalid dependencies");
  dependencies.forEach(provenance);
  if (data.parent !== undefined) provenance(data.parent);
  const license = data.license === undefined ? "unspecified" : data.license;
  check(typeof license === "string" && license.length > 0 && license.length <= 512, "Invalid license");
  const {hash: expected, ...plain} = data;
  const normalized = canonical({...plain, nodes, dependencies, license, output: root.output, precision: "float64"});
  const hash = sha256Hex(JSON.stringify(normalized));
  check(expected === undefined || expected === hash, "Spatial hash mismatch");
  const descriptor = freeze({...normalized, hash});
  function derive(options = {}, fork = false) {
    const { id = descriptor.id, version = descriptor.version, node = descriptor.result, seed, ...patch } = options;
    if (fork) check(id !== descriptor.id, "Fork requires a new id");
    check(byId.has(node), "Unknown edit target");
    const changed = nodes.map(n => n.id === node ? { ...n, parameters: {...n.parameters, ...patch} } : n);
    if (seed !== undefined) for (let i = 0; i < changed.length; i++) {
      changed[i] = {...changed[i], seed: (changed[i].seed ^ descriptor.seed ^ integer(seed, 0, 0xffffffff)) >>> 0};
    }
    return restore({...normalized, nodes: changed, id, version, seed: seed ?? descriptor.seed, parent: identity(api)});
  }
  const api = Object.freeze({
    descriptor, hash, metadata: freeze({cost: root.cost, depth: root.depth, distance: root.distance ?? null,
      capabilities: [...new Set(nodes.map(n => n.operation + "@" + n.version))]}),
    serialize: () => JSON.stringify(descriptor),
    configure: options => derive(options),
    fork: options => derive(options, true),
    copy: options => derive(options),
    sample(...args) {
      const point = args.length === 1 && Array.isArray(args[0]) ? args[0] : args;
      vector(point, d, coordinate);
      const result = root.evaluate(point, 0);
      check(Array.isArray(result) ? result.length === d && result.every(Number.isFinite) : Number.isFinite(result), "Invalid spatial result");
      return result;
    }
  });
  live.add(api);
  return api;
}

function assemble(operation, spec, options = {}) {
  record(options);
  const {id = operation, version: revision = version, license, dimensions, seed, ...parameters} = options;
  const nodes = [], dependencies = new Map(), imported = new Map();
  let first;
  function importExpression(expression) {
    const input = read(expression);
    first ??= input.descriptor;
    check(input.descriptor.dimensions === (dimensions ?? first.dimensions), "Mismatched input dimensions");
    if (imported.has(input.hash)) return imported.get(input.hash);
    for (const dep of [...input.descriptor.dependencies, identity(input)]) dependencies.set(dep.hash, dep);
    const ids = new Map();
    for (const child of input.descriptor.nodes) {
      const local = {...child, id: "n" + nodes.length};
      ids.set(child.id, local.id);
      for (const port of ports) if (child[port] !== undefined) {
        local[port] = port === "components" ? child[port].map(x => ids.get(x)) : ids.get(child[port]);
      }
      nodes.push(local);
    }
    const ref = ids.get(input.descriptor.result);
    imported.set(input.hash, ref);
    return ref;
  }
  const node = {operation, version, parameters};
  for (const key of Object.keys(spec.inputs ?? {})) {
    node[key] = key === "components" ? parameters[key].map(importExpression) : importExpression(parameters[key]);
    delete parameters[key];
  }
  node.id = "n" + nodes.length;
  return restore({schema: spatialSchema, id, version:revision, dimensions: dimensions ?? first?.dimensions ?? (spec.dimensions.includes(2) ? 2 : spec.dimensions[0]),
    seed: seed ?? first?.seed ?? 0, license: license ?? first?.license ?? "unspecified",
    dependencies: [...dependencies.values()], nodes: [...nodes, node], result: node.id});
}

const api = { restore, sampling };
for (const [family, definitions] of Object.entries(families)) {
  api[family] = {};
  for (const [name, spec] of Object.entries(definitions)) {
    const operation = family + "." + name;
    catalog.set(operation, spec);
    api[family][name] = options => assemble(operation, spec, options);
  }
}
api.operations = [...catalog].map(([operation, spec]) => ({operation, version, dimensions: spec.dimensions, inputs: spec.inputs ?? {}}));
export const spatial = freeze(api);
