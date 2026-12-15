import assert from "node:assert/strict";
import { createEngine } from "../../src/engine.js";
import { createPhysicsContractsDomain } from "../../src/core-domains/physics/contracts/index.js";
import { createPhysicsBodyDomain } from "../../src/core-domains/physics/body/index.js";
import {
  normalizeBodyDamping,
  normalizeBodyInertia,
  normalizeBodyMass,
  normalizeBodyState
} from "../../src/core-domains/physics/body/body-contracts.js";

const engine = createEngine({
  kits: [
    ...createPhysicsContractsDomain(),
    ...createPhysicsBodyDomain()
  ]
});

const expectedApis = [
  "physicsBodyIdentity",
  "physicsBodyType",
  "physicsBodyPose",
  "physicsBodyVelocity",
  "physicsBodyForce",
  "physicsBodyMass",
  "physicsBodyInertia",
  "physicsBodyDamping",
  "physicsBodySleep",
  "physicsBodyWake",
  "physicsBodyLifecycle",
  "physicsBodyState",
  "physicsBodyRegistry"
];
for (const apiName of expectedApis) {
  const api = engine.n[apiName];
  assert.ok(api, `missing ${apiName}`);
  assert.equal(typeof api.getSnapshot, "function", `${apiName}.getSnapshot`);
  assert.equal(typeof api.loadSnapshot, "function", `${apiName}.loadSnapshot`);
  const snapshot = api.getSnapshot();
  assert.doesNotThrow(() => structuredClone(snapshot));
  assert.doesNotThrow(() => api.loadSnapshot(snapshot));
}

const forceContract = engine.n.physicsBodyForce.getContract();
assert.deepEqual(forceContract.accumulators, ["force", "torque", "linearImpulse", "angularImpulse"]);
assert.equal(forceContract.applicationOwnedByProvider, true);
assert.equal(forceContract.automaticClearingOwnedByProvider, true);
const force = engine.n.physicsBodyForce.normalize({
  force: [1, 2, 3],
  torque: [4, 5, 6],
  linearImpulse: [7, 8, 9],
  angularImpulse: [10, 11, 12]
});
assert.deepEqual(force.force, [1, 2, 3]);
assert.deepEqual(force.angularImpulse, [10, 11, 12]);
assert.equal(engine.n.physicsBodyForce.inspect(force).valid, true);

const body = normalizeBodyState({
  identity: { id: "body:alpha", tags: ["dynamic", "test"] },
  type: { kind: "dynamic" },
  pose: { position: [1, 2, 3], rotation: [0, 0, 0, -2] },
  velocity: { linear: [4, 0, 0], angular: [0, 1, 0] },
  force,
  mass: { kilograms: 2 },
  inertia: { principal: [2, 4, 8] },
  damping: { linear: 0.1, angular: 0.2 }
});

assert.equal(body.identity.id, "body:alpha");
assert.deepEqual(body.pose.rotation, [0, 0, 0, 1]);
assert.equal(body.mass.inverseMass, 0.5);
assert.deepEqual(body.inertia.inversePrincipal, [0.5, 0.25, 0.125]);
assert.deepEqual(body.force.force, [1, 2, 3]);
assert.doesNotThrow(() => structuredClone(body));
assert.equal(JSON.stringify(body).includes("Rapier"), false);
assert.equal(JSON.stringify(body).includes("PhysX"), false);
assert.equal(JSON.stringify(body).includes("GPUBuffer"), false);

assert.throws(() => normalizeBodyMass({ kilograms: 0 }, { bodyType: "dynamic" }), /greater than 0/);
assert.throws(() => normalizeBodyMass({ kilograms: 1 }, { bodyType: "static" }), /must equal 0/);
assert.throws(() => normalizeBodyInertia({ principal: [1, 0, 1] }, { bodyType: "dynamic" }), /greater than 0/);
assert.throws(() => normalizeBodyDamping({ linear: -1 }), /at least 0/);

const registry = engine.n.physicsBodyRegistry;
const define = {
  operationId: "body:define:alpha",
  body
};
const created = registry.defineBody(define);
assert.equal(created.result.created, true);
assert.equal(created.result.record.revision, 1);
assert.deepEqual(registry.defineBody(define), created, "exact command replay must be idempotent");
assert.equal(registry.hasBody("body:alpha"), true);
assert.equal(registry.getBody("body:alpha").identity.id, "body:alpha");

const changedBody = normalizeBodyState({
  ...body,
  pose: { position: [2, 2, 3], rotation: [0, 0, 0, 1] }
});
const replaced = registry.replaceBody({
  operationId: "body:replace:alpha",
  expectedRevision: 1,
  body: changedBody
});
assert.equal(replaced.result.changed, true);
assert.equal(replaced.result.record.revision, 2);
assert.deepEqual(registry.listBodies().map((entry) => entry.identity.id), ["body:alpha"]);

const beforeSleep = registry.getRecord("body:alpha").revision;
const slept = registry.sleepBody({
  operationId: "body:sleep:alpha",
  bodyId: "body:alpha",
  expectedRevision: beforeSleep,
  reason: "test",
  tickId: 1
});
assert.equal(slept.result.record.body.sleep.sleeping, true);
const woke = registry.wakeBody({
  operationId: "body:wake:alpha",
  bodyId: "body:alpha",
  expectedRevision: slept.result.record.revision,
  reason: "test",
  tickId: 2
});
assert.equal(woke.result.record.body.sleep.sleeping, false);

const snapshot = registry.getSnapshot();
assert.doesNotThrow(() => structuredClone(snapshot));
registry.reset();
assert.equal(registry.hasBody("body:alpha"), false);
registry.loadSnapshot(snapshot);
assert.equal(registry.getRecord("body:alpha").revision, woke.result.record.revision);

const removed = registry.removeBody({
  operationId: "body:remove:alpha",
  bodyId: "body:alpha",
  expectedRevision: woke.result.record.revision
});
assert.equal(removed.result.removed, true);
assert.equal(registry.hasBody("body:alpha"), false);

console.log("core physics body smoke ok");

// The same pose crosses the provider, registry and host checkpoint boundary.
const normalizePose = engine.n.physicsBodyPose.normalize;
for (const rotation of [[.32,.3,-.15,5], [1,2,3,-4],
    [Number.MAX_VALUE,Number.MAX_VALUE,0,1]]) {
  const pose = normalizePose({rotation});
  assert.ok(Math.abs(Math.hypot(...pose.rotation)-1)<=4*Number.EPSILON);
  assert.deepEqual(normalizePose(JSON.parse(JSON.stringify(pose))),pose);
  assert.deepEqual(normalizePose({rotation:rotation.map(x=>-x)}),pose);
}
assert.throws(()=>normalizePose({rotation:[1,,0,0]}));
