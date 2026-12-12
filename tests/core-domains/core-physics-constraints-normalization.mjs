import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  CONSTRAINT_TYPES, normalizeConstraintAxis as axis,
  normalizeConstraintQuaternion as quaternion, normalizeConstraintDescriptor as normalize,
  normalizeConstraintDefinitionCommand as definition,
  normalizeConstraintReplacementCommand as replacement,
  normalizeConstraintRecord as record, normalizeConstraintRegistrySnapshot as snapshot,
  sameConstraintValue, canonicalConstraintValue
} from "../../src/core-domains/physics/constraints/constraints-contracts.js";

// Exact JSON round trips, including non-cardinal axes and extreme finite magnitudes.
const copy = value => JSON.parse(JSON.stringify(value));
const hash = value => createHash("sha256").update(JSON.stringify(canonicalConstraintValue(value))).digest("hex");
const tolerance = 4 * Number.EPSILON;
const axisTypes = new Set(["hinge", "slider", "cone-twist", "spring", "limit", "motor", "drive"]);
const counts = { axes: 0, quaternions: 0, descriptors: 0, definitions: 0, replacements: 0, records: 0, snapshots: 0, invalid: 0 };
let maxNormError = 0;
function assertUnit(value) {
  const error = Math.abs(Math.hypot(...value) - 1);
  maxNormError = Math.max(maxNormError, error);
  assert.ok(error <= tolerance, `Unit length error: ${error}`);
  assert.ok(value.every(x => Number.isFinite(x) && !Object.is(x, -0)));
}
function verifyAxis(input) {
  const before = structuredClone(input), normalized = axis(input, "axis");
  assert.deepEqual(input, before);
  assertUnit(normalized);
  assert.deepEqual(axis(copy(normalized), "axis"), normalized);
  counts.axes++;
  return normalized;
}
function verifyQuaternion(input) {
  const before = structuredClone(input), normalized = quaternion(input, "rotation");
  assert.deepEqual(input, before);
  assertUnit(normalized);
  assert.deepEqual(quaternion(copy(normalized), "rotation"), normalized);
  assert.deepEqual(quaternion(input.map(x => -x), "rotation"), normalized);
  counts.quaternions++;
  return normalized;
}
function verifyDescriptor(type, a, q, commands) {
  const input = {
    type, id: "joint", bodyA: "a", bodyB: "b",
    frames: { bodyA: { rotation: q }, bodyB: { rotation: q.map(x => -x) } }
  };
  if (axisTypes.has(type)) input.parameters = { axisA: a, axisB: a.map(x => -x) };
  const before = structuredClone(input), normalized = normalize(input);
  assert.deepEqual(input, before);
  assert.deepEqual(normalize(copy(normalized)), normalized);
  assertUnit(normalized.frames.bodyA.rotation);
  if (axisTypes.has(type)) assertUnit(normalized.parameters.axisA);
  counts.descriptors++;
  if (!commands) return;
  const define = definition({ operationId: "define", constraint: input });
  assert.deepEqual(definition(copy(define)), define);
  assert.equal(hash(definition(copy(define))), hash(define));
  counts.definitions++;
  const replace = replacement({ operationId: "replace", constraint: input, expectedRevision: 1 });
  assert.deepEqual(replacement(copy(replace)), replace);
  assert.equal(hash(replacement(copy(replace))), hash(replace));
  counts.replacements++;
  const entry = record({ constraint: normalized, revision: 1 });
  assert.deepEqual(record(copy(entry)), entry);
  assert.deepEqual(entry.constraint, define.constraint);
  counts.records++;
  const state = snapshot({ id: "constraint-registry-kit", domain: "physics-constraint-registry", version: "1", config: {}, descriptors: {}, policies: {}, metadata: {}, adapters: [], sequence: 1, lastEvent: null, constraints: { joint: entry }, order: ["joint"], constraintRevision: 1 });
  const restored = snapshot(copy(state));
  assert.deepEqual(restored, state);
  assert.ok(sameConstraintValue(restored, state));
  assert.equal(hash(restored), hash(state));
  counts.snapshots++;
}

const regressionAxis = [0.23884253622964025, -0.1552464123815298, 0.937566579785198];
const regressionRotation = [-0.5537769952788949, 0.8190693431533873, -0.1294516623020172, 0.9439426804892719];
verifyAxis(regressionAxis);
verifyQuaternion(regressionRotation);
verifyAxis([Number.MAX_VALUE, Number.MAX_VALUE, -Number.MAX_VALUE]);
verifyQuaternion([Number.MAX_VALUE, -Number.MAX_VALUE, Number.MAX_VALUE, -Number.MAX_VALUE]);
verifyAxis([1 + Number.EPSILON, -0, 0]);
verifyQuaternion([-0, 0, -0, -1]);
let seed = 0x51f0a1;
function random() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296 * 2 - 1; }
for (let i = 0; i < 2000; i++) {
  const scale = i < 1000 ? 1 : 10 ** (-10 + i % 319);
  const a = [random() * scale, random() * scale, random() * scale];
  const q = [random() * scale, random() * scale, random() * scale, random() * scale];
  if (Math.hypot(...a) <= 1e-12 || Math.hypot(...q) <= 1e-12) continue;
  verifyAxis(a); verifyQuaternion(q);
  for (const type of CONSTRAINT_TYPES) verifyDescriptor(type, a, q, i < 100);
}
for (const [fn, values] of [[axis, [[0,0,0], [1e-12,0,0], [Infinity,0,0], new Array(3)]], [quaternion, [[0,0,0,0], [0,0,0,1e-12], [NaN,0,0,1], new Array(4)]]]) {
  for (const input of values) { assert.throws(() => fn(input, "invalid"), TypeError); counts.invalid++; }
}
assert.equal(normalize({ type: "spring", id: "spring", bodyA: "a", bodyB: "b" }).parameters.stiffness, 1);
assert.equal(normalize({ type: "drive", id: "drive", bodyA: "a", bodyB: "b" }).parameters.stiffness, 0);
console.log(JSON.stringify({ result: "passed", counts, maxNormError, tolerance }));
