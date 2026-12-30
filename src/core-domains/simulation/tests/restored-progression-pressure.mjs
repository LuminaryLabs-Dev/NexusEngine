import assert from "node:assert/strict";

import { createEngine } from "../../../engine.js";
import { createSimulationKit } from "../kits/simulation-kit/index.js";
import { createHazardFieldKit } from "../hazard-field/kits/hazard-field-kit/index.js";
import { createLifecycleProgressionKit } from "../progression/lifecycle/kits/lifecycle-progression-kit/index.js";
import { createPursuitPressureKit } from "../pursuit-pressure/kits/pursuit-pressure-kit/index.js";

const collisionEngine = createEngine({ kits: [
  createSimulationKit(),
  createHazardFieldKit({ bounds: { width: 100, height: 100 }, hazards: [{ id: "spawn-1", x: 50, y: 50 }], spawnRules: [{ id: "spawn", firstAt: 1, intervalSeconds: 1 }], maxHazards: 2 })
] });
const collisionBefore = collisionEngine.n.hazardField.getSnapshot();
assert.throws(() => collisionEngine.n.hazardField.advance({ operationId: "hazard:collision", delta: 1 }), /collides/);
assert.deepEqual(collisionEngine.n.hazardField.getSnapshot(), collisionBefore);

const engine = createEngine({ kits: [
  createSimulationKit(),
  createHazardFieldKit({ bounds: { width: 100, height: 100 }, hazards: [{ id: "hazard", x: 10, y: 10, radius: 3, metadata: { nested: true } }] }),
  createLifecycleProgressionKit({ items: [
    { id: "foundation", durationSeconds: 0 },
    { id: "upgrade", prerequisites: ["foundation"], durationSeconds: 2, cost: { account: "cash", amount: 5 }, effects: { facility: { id: "mill" } } }
  ] }),
  createPursuitPressureKit({ startDistance: 5, catchDistance: 8, dangerDistance: 20, warningDistance: 40, maxDistance: 100 })
] });

const hazardBefore = engine.n.hazardField.getSnapshot();
const hits = engine.n.hazardField.checkCircle({ x: 10, y: 10, radius: 1 });
hits[0].metadata.changed = true;
assert.deepEqual(engine.n.hazardField.getSnapshot(), hazardBefore);
assert.throws(() => engine.n.hazardField.setBounds({ operationId: "hazard:bounds", bounds: { width: 2, height: 2, padding: 0 } }), /does not fit/);

const lifecycleBefore = engine.n.lifecycleProgression.getSnapshot();
assert.throws(() => engine.n.lifecycleProgression.start({ operationId: "lifecycle:blocked", itemId: "upgrade" }), /prerequisites/);
assert.deepEqual(engine.n.lifecycleProgression.getSnapshot(), lifecycleBefore);
const foundation = engine.n.lifecycleProgression.start({ operationId: "lifecycle:foundation", itemId: "foundation" });
assert.equal(foundation.result.item.status, "complete");
const upgrade = engine.n.lifecycleProgression.start({ operationId: "lifecycle:upgrade", itemId: "upgrade" });
assert.equal(upgrade.result.cost.amount, 5);
assert.equal(engine.n.economy, undefined, "Lifecycle cost remains descriptive without an adapter");
const progressed = engine.n.lifecycleProgression.advance({ operationId: "lifecycle:advance", delta: 2 });
assert.equal(progressed.result.completed[0].id, "upgrade");
assert.equal(progressed.result.effects[0].effects.facility.id, "mill");

assert.equal(engine.n.pursuitPressure.getState().caught, true);
assert.equal(engine.n.pursuitPressure.getState().band, "caught");
assert.throws(() => engine.n.pursuitPressure.setDistance({ operationId: "pursuit:bad-recovery", distance: 30 }), /explicit recovery/);
engine.n.pursuitPressure.recover({ operationId: "pursuit:recover", distance: 15 });
engine.n.pursuitPressure.setDistance({ operationId: "pursuit:warning", distance: 35 });
engine.n.pursuitPressure.setDistance({ operationId: "pursuit:caught", distance: 4 });
assert.equal(engine.n.pursuitPressure.getState().transitionHistory.length, 3);
assert.equal(engine.n.pursuitPressure.getState().caught, true);

// An unconfigured opener must find every service through the imported documents.
const sequence = name => new URL("../../../../examples/portable/sequences/" + name + ".nexus", import.meta.url);
for (const name of ["Spawn", "Inventory", "Objectives", "Checkpoint", "Door", "TimedEvent"]) {
  const session = await createEngine().open(sequence(name), { mount: false, record: true });
  assert.deepEqual((await session.prepared.fork().reproduce(session.receipt)).outputs, session.outputs);
  if (name === "Inventory") assert.deepEqual(session.outputs, session.engine.n.cargoManifest.collectNearby(session.document.defaults));
  if (name === "TimedEvent") assert.deepEqual(session.outputs, { remaining: 0, expired: true });
  if (name === "Door") assert.deepEqual(await session.prepared.run({ unlocked: false }), { open: false, entered: false });
  session.dispose();
}

const session = await createEngine().open(sequence("Play"), { mount: false });
const { prepared, document, outputs } = session;
assert.equal(outputs.state.phase, "ready");
assert.deepEqual(outputs.state.players.p1, { checkpoint: "start", position: [0, 0, 0] });
const config = {
  ...document.defaults.config, ordered: true, seconds: 1,
  items: [{ id: "first", node: "post" }, { id: "second", node: "gate" }]
};
const join = peerId => ({ type: "join", peerId });
const act = peerId => ({ type: "act", peerId });
const move = (peerId, x) => ({ type: "move", peerId, position: [x, 0, 0] });
const step = async (state, commands, dt = 0.05, rules = config) =>
  (await prepared.run({ state, commands, dt, config: rules })).state;

const start = await step({}, [join("a"), join("b")]);
const remote = (type, fields = {}) => ({ type: "input", peerId: "a", input: { type, ...fields } });
assert.deepEqual(await step(start, [remote("move", { position: [6, 0, 0] }), remote("leave"),
  remote("go", { node: "missing" }), remote("step", { x: 1, z: 1 })]), start);
const routeConfig = { ...config, seconds: 20, speed: 3 };
const routeStart = await step({}, [join("a"), join("b")], 0, routeConfig);
const walking = await prepared.run({ state: routeStart, config: routeConfig, dt: 0.5,
  commands: [remote("go", { peerId: "b", node: "gate" })] }, { record: true });
const midway = walking.outputs.state;
assert.deepEqual(midway.players.a.position, [1.5, 0, 0]);
assert.deepEqual(midway.players.b.position, [0, 0, 0]);
assert.deepEqual(midway.routes.a.route, ["post", "gate"]);
assert.deepEqual((await prepared.fork().reproduce(JSON.parse(JSON.stringify(walking.receipt)))).outputs, walking.outputs);
const turn = await step(midway, [remote("go", { node: "start" })], 0.5, routeConfig);
assert.deepEqual(turn.players.a.position, [3, 0, 0]);
assert.deepEqual(turn.routes.a.route, ["start"]);
const picked = await step(turn, [remote("act"), remote("respawn")], 1, routeConfig);
assert.deepEqual(picked.collected, ["first"]);
assert.deepEqual(picked.players.a.position, [0, 0, 0]);
const forward = await step(picked, [remote("step", { x: 1, z: 0 })], 0.5, routeConfig);
assert.deepEqual(forward.players.a.position, [1.5, 0, 0]);
const returned = await step(forward, [remote("respawn")], 0.1, routeConfig);
assert.deepEqual(returned.players.a.position, [3, 0, 0]);
assert.equal(returned.routes, undefined);
assert.equal((await step(forward, [{ type: "leave", peerId: "a" }], 0.05, routeConfig)).routes, undefined);
assert.equal((await step(forward, [], 20, routeConfig)).routes, undefined);
assert.deepEqual(await step(start, [join("a"), act("absent")], 2), start);
const early = await step(start, [move("b", 6), act("b")]);
assert.deepEqual(early.collected, []);
assert.equal(early.phase, "playing");
const first = await step(early, [move("a", 3), act("a"), act("a"), move("a", 0)]);
assert.deepEqual(first.collected, ["first"]);
assert.equal(first.players.a.checkpoint, "post");
assert.equal(first.players.b.checkpoint, "start");
assert.equal(first.open, false);
assert.deepEqual(start.players.a.position, [0, 0, 0]);
assert.deepEqual(early.collected, []);
const saved = await step(first, [{ type: "respawn", peerId: "a" }]);
assert.deepEqual(saved.players.a.position, [3, 0, 0]);
const ready = await step(saved, [act("b")]);
assert.deepEqual(ready.collected, ["first", "second"]);
assert.equal(ready.open, true);
assert.equal(ready.phase, "playing", "a pickup cannot also enter the door");
const rejoined = await step(ready, [{ type: "leave", peerId: "a" }, join("c")]);
assert.deepEqual(Object.keys(rejoined.players), ["b", "c"]);
assert.deepEqual(rejoined.collected, ready.collected);
assert.equal(rejoined.players.c.checkpoint, "start");
const result = await prepared.run({ config, state: rejoined, commands: [act("b")] }, { record: true });
const won = result.outputs.state;
assert.equal(won.phase, "won");
assert.deepEqual((await prepared.fork().reproduce(JSON.parse(JSON.stringify(result.receipt)))).outputs, result.outputs);
assert.deepEqual(await step(won, [move("b", 0), act("b")], 2), won);
const restart = await step(won, [{ type: "restart", peerId: "b" }, act("c")]);
assert.deepEqual(restart, await step({}, [join("b"), join("c")]));
let lost = await step(start, [act("b")]);
for (let i = 1; i < 20; i++) {
  assert.equal(lost.phase, "playing");
  lost = await step(lost, []);
}
assert.equal(lost.remaining, 0);
assert.equal(lost.phase, "lost");
assert.deepEqual(await step(lost, [act("b")], 2), lost);
assert.deepEqual(await step(lost, [{ type: "restart", peerId: "b" }]), start);
const free = await step(start, [move("b", 6), act("b")], 0, { ...config, ordered: false, checkpoint: false });
assert.deepEqual(free.collected, ["second"]);
assert.equal(free.players.b.checkpoint, "start");
await assert.rejects(step(start, [move("a", "3")]), /position/);
await assert.rejects(step(start, [join("__proto__")]), /peerId/);
await assert.rejects(step(start, [{ type: "teleport", peerId: "a" }]), /command/);
await assert.rejects(step(start, [], -1), /dt/);
await assert.rejects(step(start, [], 0, { ...config, spawn: "gone" }), /node/);
await assert.rejects(step(start, [], 0, { ...config, items: [config.items[0], config.items[0]] }), /Duplicate item/);
assert.deepEqual(await step({}, [join("a"), join("b")]), start);
session.dispose();

console.log("restored Hazard, Pursuit, Lifecycle and reusable round sequences: ok");
