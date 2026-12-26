import test from "node:test";
import assert from "node:assert/strict";
import { createSequence } from "nexusengine/domains/runtime/sequence";
const base = {
  version: "1",
  inputs: { x: "number" },
  outputs: { x: "number" },
};
const add = {
  ...base,
  id: "add",
  pure: true,
  execute: ({ x }) => ({ x: x + 1 }),
};
const seq = {
  ...base,
  id: "child",
  steps: [{ id: "a", use: "add", version: "1", bind: { x: "input.x" } }],
  publish: { x: "a.x" },
};
const parent = {
  ...seq,
  id: "parent",
  steps: [
    { ...seq.steps[0], use: "child" },
    { id: "b", use: "add", version: "1", bind: { x: "a.x" } },
  ],
  publish: { x: "b.x" },
  interval: 2,
  events: ["go"],
};
const resolve = (id) => ({ add, child: seq, parent })[id];
test("compatible substitutions, reuse, scoped instances, schedule, events and receipts", async () => {
  const f = createSequence({ resolve }),
    s = f.prepare("parent");
  const a = await s.run({ x: 2 }, { record: true });
  assert.equal(a.outputs.x, 4);
  assert.deepEqual(
    (await s.run({ x: 2 }, { record: true })).trace.map((t) => t.action),
    ["reuse", "reuse"],
  );
  assert.deepEqual((await f.reproduce(a.receipt)).outputs, a.outputs);
  await assert.rejects(s.reproduce({ ...a.receipt, inputs: { x: 4 } }));
  assert.equal((await s.react("go", { x: 6 })).x, 8);
  assert.equal(s.react("ignore", {}), undefined);
  s.pause();
  assert.deepEqual(await s.advance(4, { x: 5 }), []);
  s.resume();
  assert.deepEqual(await s.advance(4, { x: 5 }), [{ x: 7 }, { x: 7 }]);
  const swapped = structuredClone(parent);
  swapped.steps[0].use = "add";
  assert.deepEqual((await f.run(swapped, { x: 2 }, { record: true })).outputs, a.outputs);
});
test("invalid ports, references, versions, cycles and bounds", () => {
  for (const patch of [
    { use: "absent" },
    { version: "2" },
    { bind: { x: "b.x" } },
    { bind: { x: "input.y" } },
    { repeat: 10000 },
    { use: "parent" },
  ]) {
    const d = structuredClone(parent);
    Object.assign(d.steps[0], patch);
    assert.throws(() => createSequence({ resolve }).prepare(d));
  }
});
test("pause step, conditional and bounded repeats", async () => {
  let count = 0;
  const d = structuredClone(parent);
  d.inputs.ok = "boolean";
  Object.assign(d.steps[1], {
    when: "input.ok",
    otherwise: { x: "a.x" },
    repeat: 3,
  });
  const s = createSequence({ resolve: (id) =>
    id === "add"
      ? {
          ...add,
          pure: false,
          execute: (args) => {
            count++;
            return add.execute(args);
          },
        }
      : resolve(id),
  }).prepare(d);
  const p = s.run({ x: 1, ok: true }, { step: true });
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(s.inspect().state, "paused");
  s.resume();
  assert.equal((await p).x, 3);
  assert.equal(count, 4);
  assert.equal((await s.run({ x: 1, ok: false })).x, 2);
});
test("late results never publish after cancellation", async () => {
  let release;
  const s = createSequence({ resolve: () => ({
    ...add,
    execute: () => new Promise((r) => (release = r)),
  }) }).prepare(seq);
  const p = s.run({ x: 2 });
  await new Promise((r) => setTimeout(r, 5));
  s.cancel();
  release({ x: 11 });
  await assert.rejects(p);
  assert.equal(s.inspect().last, null);
});
test("failed siblings cannot publish, and duplicate IDs are rejected", async () => {
  const api = createEngine().n.sequence;
  for (const flow of ["All", "FirstFinished", "FirstSuccess"]) {
    const spec = { id:"peers", version:"1", flow, inputs:{}, outputs:{},
      steps:["a","b"].map(id => ({ id, use:"realtime.watch", config:{ event:id } })) };
    assert.equal(api.lint({ ...spec, steps: [spec.steps[0],spec.steps[0]] }).ok, false);
    const s = api.prepare(spec);
    const result = s.run();
    await settle();
    if (flow === "FirstSuccess") {
      api.dispatch("a", {});
      await result;
      assert.equal(s.inspect().state, "finished");
    } else {
      s.cancel();
      await assert.rejects(result);
      assert.equal(s.inspect().last, null);
    }
    api.dispatch("b", {});
    assert.equal(s.operationId("b"), undefined);
  }
  for (const flow of ["All", "FirstFinished", "FirstSuccess"]) {
    let failed = false;
    const prepared = createSequence({ resolve: id => ({ id, version: "1", inputs:{}, outputs:{},
      execute(_, run) {
        if (id === "fail" || flow === "FirstSuccess") throw Error("failed");
        return new Promise(resolve => run.signal.addEventListener("abort", () => {
          failed = true; resolve({});
        }));
      } }) }).prepare({ id:"root", version:"1", flow, inputs:{}, outputs:{},
        steps:[{id:"first",use:"fail"},{id:"other",use:"pending"}] });
    await assert.rejects(prepared.run());
    if (flow !== "FirstSuccess") assert.equal(failed, true);
    assert.equal(prepared.inspect().last, null);
    assert.equal(prepared.inspect().state, "failed");
  }
});

import { createEngine } from "nexusengine";
import {createDataKit} from "nexusengine/domains/runtime/data";
import { createSequenceKit } from "nexusengine/domains/runtime/sequence";
test("installed domains expose a single execution service", async () => {
  const e = createEngine({sequence: {resolve}});
  e.installKit(createDataKit());
  assert(e.n.ownersOf("n:runtime:sequence").includes("runtime-sequence-kit"));
  assert.equal(e.n.factory, undefined);
  assert.equal((await e.n.sequence.run("parent", { x: 4 })).x, 6);
});
test("cancellation releases even a noncooperative provider", async () => {
  const s = createSequence({ resolve: () => ({
    ...add,
    execute: () => new Promise(() => {}),
  }) }).prepare(seq);
  const p = s.run({ x: 1 });
  await new Promise((r) => setTimeout(r, 5));
  s.cancel();
  await assert.rejects(p);
});

import { readFileSync } from "node:fs";
import { defineRuntimeKit } from "nexusengine";
import {
  createReferenceEngine, impactInputs, impactSettings, eruptionInputs, enterCrater, activateValve,
} from "../examples/kit-integration/scenario.mjs";

const reference = file => readFileSync(new URL("../examples/kit-integration/" + file + ".nexus", import.meta.url), "utf8");
const settle = () => new Promise(resolve => setImmediate(resolve));

test("installed operations, generic values, independent engines and direct domain event injection", async () => {
  const e = createEngine(), n = e.n;
  e.installKit(createDataKit());
  const measurement = {
    id: "measurement.double", version: "1", pure: true,
    inputs: { x: "number" }, outputs: { value: "number" },
    execute: ({ x }) => ({ value: x * 2 }),
  };
  const doc = {
    id: "Scale", version: "1", inputs: { useScaled: "boolean", x: "number" },
    steps: [
      { id: "select", use: "sequence.select", bind: {
        condition: "input.useScaled", ifTrue: "scale.value", ifFalse: "input.x",
      } },
      { id: "scale", use: measurement.id, bind: { x: "input.x" } },
    ],
    outputs: { value: "select.value" },
  };
  const text = JSON.stringify(doc);
  assert.throws(() => n.sequence.prepare(text), /Unavailable/);
  e.installKit(defineRuntimeKit({ id: "measurement", operations: [measurement] }));
  assert.throws(() => e.installKit(defineRuntimeKit({ id: "another", operations: [measurement] })), /duplicate/);
  assert.throws(() => createEngine().n.sequence.prepare(text), /Unavailable/);
  const run = n.sequence.prepare(text);
  assert.deepEqual(await run.run({ x: 5, useScaled: true }), { value: 10 });
  const produced = await n.sequence.prepare(text).run({ x: 7, useScaled: false }, { record: true });
  assert.equal(produced.outputs.value, 7);
  let received;
  const unsubscribe = run.bindTrigger("sample", x => ({ x, useScaled: true }), (error, output) => {
    assert.ifError(error);
    received = output.value;
  });
  n.sequence.dispatch("sample", 8);
  await settle();
  assert.equal(received, 16);
  unsubscribe();
  n.sequence.dispatch("sample", 12);
  await settle();
  assert.equal(received, 16);
  doc.steps[0].bind.ifFalse = "input.useScaled";
  assert.throws(() => n.sequence.prepare(JSON.stringify(doc)), /Incompatible/);
  doc.steps[1].version = "99";
  assert.throws(() => n.sequence.prepare(JSON.stringify(doc)), /incompatible/);
});

test("LavaImpact replays a locked scene, varies seeds, and accepts a native ground event once", async () => {
  const { n } = createReferenceEngine();
  const doc = reference("LavaImpact");
  const context = impactSettings();
  const producer = n.sequence.prepare(doc, { context });
  const product = await producer.run(impactInputs, { record: true });
  const { scene } = product.outputs;
  assert.equal(product.receipt.dependencies.length,4);
  for (const item of product.receipt.dependencies)
    assert.match(item.fingerprint,/^sha256:[0-9a-f]{64}$/);
  assert.deepEqual(await n.sequence.run(doc, impactInputs, { context }), product.outputs);
  assert.deepEqual((await n.sequence.reproduce(JSON.parse(JSON.stringify(product.receipt)))).outputs, product.outputs);
  assert.equal(scene.instances.length, context.geometry.fragments);
  assert.equal(scene.effects[0].definition.id, "embers");
  assert.equal(n.particleSystem.frame().particles.length, 0);
  assert.deepEqual((await producer.fork().reproduce(product.receipt)).outputs, product.outputs);
  const variant = await producer.run({ ...impactInputs, seed: 127 }, { record: true });
  assert.notDeepEqual(variant.outputs.scene.meshes, scene.meshes);
  context.geometry.toughness = 1000;
  const stronger = n.sequence.prepare(doc, { context });
  await assert.rejects(stronger.reproduce(product.receipt));
  assert.equal((await stronger.run(impactInputs, { record: true })).outputs.scene.instances.length, 1);
  delete context.impact.distance;
  await assert.rejects(n.sequence.prepare(doc, { context }).run(impactInputs, { record: true }), /energy/);
  const event = { operationId: "landing", body: {
    position: { x: 0, y: 1, z: 0 }, velocity: { x: 0, y: -10, z: 0 },
  } };
  let runs = 0;
  const unbind = producer.bindTrigger("physics.impact", ({ position, force }) => {
    runs++;
    return { ...impactInputs, position, force };
  }, error => assert.ifError(error));
  n.worldContact.resolve(event);
  await settle();
  assert.equal(producer.inspect().state, "finished");
  n.worldContact.resolve(event);
  await settle();
  assert.equal(runs, 1);
  unbind();
});

test("VolcanicEruption filters entry, shakes, resolves both races, releases resources and restores remaining time", async () => {
  const { n } = createReferenceEngine();
  const text = reference("VolcanicEruption");
  const open = () => n.sequence.prepare(text);
  const inputs = eruptionInputs();
  let frame = 0;
  const advance = async delta => {
    n.schedule.advance({ operationId: "frame-" + ++frame, delta });
    await settle();
  };
  const a = open(), b = open();
  const first = a.run(inputs), other = b.run({ ...inputs, player: { id: "other" } });
  await settle();
  enterCrater(n, inputs);
  await settle();
  assert.equal(n.schedule.pendingTimers(), 1);
  await advance(0.125);
  assert.notDeepEqual(n.camera.smoothing.getDescriptor("main").position, [0,0,0]);
  await advance(1.125);
  assert.deepEqual(n.camera.smoothing.getDescriptor("main").position, [0,0,0]);
  assert.deepEqual(n.renderMaterialContract.getDescriptors("appearance").crater.emissive, inputs.crater.emissive);
  activateValve(n, inputs, 2);
  n.schedule.advance({ operationId: "same-tick", delta: inputs.escapeWindow });
  const success = await first;
  assert.equal(success.prevented, true);
  assert.equal(success.effect.definitionId, "steam");
  assert.equal(n.schedule.pendingTimers(), 0);
  assert.ok(a.inspect().trace.some(x => x.operation === "schedule.timer" && x.action === "cancelled"));
  assert.equal(b.inspect().state, "running");
  b.cancel();
  await assert.rejects(other, { name: "AbortError" });
  const c = open(), pending = c.run(inputs);
  await settle();
  enterCrater(n, inputs);
  await settle();
  await advance(inputs.shakeDuration);
  await advance(2);
  const checkpoint = JSON.parse(JSON.stringify(c.snapshot()));
  c.cancel();
  await assert.rejects(pending, { name: "AbortError" });
  assert.equal(n.schedule.pendingTimers(), 0);
  const restored = open();
  const deadline = restored.restore(checkpoint);
  await settle();
  await advance(2.5);
  assert.equal(restored.inspect().state, "running");
  await advance(0.5);
  assert.equal((await deadline).effect.definitionId, "ejecta");
  assert.equal(restored.inspect().last.output.prevented, false);
  assert.equal(n.schedule.pendingTimers(), 0);
  activateValve(n, inputs, 6);
  assert.ok(restored.inspect().trace.some(x => x.operation === "interaction.watch" && x.action === "cancelled"));
  assert.throws(() => open().restore({ ...checkpoint, lock: "invalid" }), /Incompatible/);
});

test("timed effects share the camera player and release offsets on cancellation or schedule reset", async () => {
  const { n } = createReferenceEngine();
  const doc = JSON.stringify({
    id: "Motion", version: "1", inputs: { effect: "object", target: "object" },
    steps: [{ id: "play", use: "effects.play", bind: { target: "input.target", effect: "input.effect" } }],
    outputs: { value: "play.result" },
  });
  const s = n.sequence.prepare(doc);
  for (const reason of ["cancel", "reset"]) {
    const done = s.run({ effect: { kind: "shake", duration: 1 }, target: {} });
    await settle();
    n.schedule.advance({ operationId: reason, delta: 0.12 });
    if (reason === "cancel") s.cancel();
    else n.schedule.reset();
    await assert.rejects(done);
    assert.equal(n.schedule.pendingTimers(), 0);
    assert.deepEqual(n.camera.smoothing.getDescriptor("main").position, [0,0,0]);
  }
  const emission = await s.run({ effect: { kind: "emission", emissive: [1,2,3] }, target: { id: "lamp" } });
  assert.equal(emission.value.id, "lamp");
  await assert.rejects(s.run({ effect: { kind: "missing" }, target: {} }), /Unregistered/);
  assert.equal(s.inspect().state, "failed");
});

import { createScheduleKit } from "nexusengine/domains/runtime/schedule";
import {
  createXRRigKit, sampleDesktop, sampleTouch, sampleGamepad, sampleWebXR, sampleOpenXR,
} from "nexusengine/domains/xr";

test("optional Sequence, independent Schedule and nested composition phases", async () => {
  const engine = createEngine({ sequence: false, kits: [createScheduleKit()] });
  assert.equal(engine.n.sequence, undefined);
  let fired = 0;
  engine.n.schedule.once(0.1, () => fired++);
  engine.n.schedule.advance({ operationId: "test", delta: 0.1 });
  engine.tick();
  assert.equal(fired, 1);
  engine.installKit(createSequenceKit());
  const log = [];
  const record = { ...add, pure: false, execute({x}, {path}) {
    log.push(path);
    if (path.includes("/bad#")) throw Error("blocked passage");
    return { x: x + 1 };
  }};
  const step = (id, phase, use = "add") => ({id, phase, use, bind: { x: "input.x" }});
  const child = { id: "inside", version: "1", inputs: base.inputs, flow: "Linear",
    steps: [step("end", "after"), step("do", "during"), step("start", "before")], outputs: { x: "end.x" } };
  const doc = { id: "outside", version: "1", inputs: { x: "number", route: "string" },
    definitions: [child], flow: "Choice", choose: "input.route",
    steps: [step("begin", "before"), step("good", "during", "inside"), step("bad", "during"),
      { ...step("finish", "after"), bind: { x: "result.x" } }],
    outputs: { result: "finish.x", winner: "winner.id" } };
  engine.installKit(defineRuntimeKit({ id: "math", operations: [record] }));
  const open = () => engine.n.sequence.prepare(doc);
  const values = { x: 1, route: "good" };
  assert.deepEqual(await open().run(values), {result: 3, winner: "good"});
  assert.deepEqual(log.map(path => path.split("/").at(-1)), ["begin#0","start#0","do#0","end#0","finish#0"]);
  await assert.rejects(open().run({...values, route: "missing"}), /branch/);
  doc.flow = "FirstFinished";
  await assert.rejects(open().run(values), /blocked/);
  doc.flow = "FirstSuccess";
  assert.equal((await open().run(values)).winner, "good");
  doc.steps = doc.steps.filter(step => step.id !== "good");
  await assert.rejects(open().run(values), AggregateError);
  doc.steps = doc.steps.filter(step => step.id !== "bad");
  assert.throws(open, /at least one/);
  doc.flow = "Linear";
  doc.steps[0].after = ["finish"];
  doc.steps[1].bind.x = "begin.x";
  doc.outputs = {result:"finish.x"};
  assert.throws(open, /Cyclic/);
});

import { createRenderVisibilityDomain } from "nexusengine/domains/render";
test("shared physics values and independent render overrides compose by type", async () => {
  const engine = createReferenceEngine(), { n } = engine;
  for (const kit of createRenderVisibilityDomain()) engine.installKit(kit);
  const doc = { id: "Shared", version: "1", inputs: { a: "vector3", b: "vector3", force: "number",
    range: "number", levels: "array", left: "integer", right: "integer", bounds: "object",
    none: "array", sensor: "boolean", phase: "string" }, steps: [
    { id:"point", use:"physics.contactPoint", bind:{ a:"input.a", b:"input.b" } },
    { id:"normal", use:"physics.contactNormal", bind:{ normal:"input.b" } },
    { id:"push", use:"physics.contactImpulse", bind:{ normal:"normal.direction", magnitude:"input.force" } },
    { id:"lod", use:"render.lod", bind:{ range:"input.force", thresholds:"input.levels" } },
    { id:"visible", use:"render.distanceVisible", bind:{bounds:"input.bounds",eye:"point.position",maxDistance:"input.range"} },
    { id:"layer", use:"render.layersOverlap", bind:{first:"input.left",second:"input.right"} },
    { id:"change", use:"physics.transitions", bind:{before:"input.none",current:"input.none"} },
    { id:"match", use:"physics.contacts", bind:{transitions:"change.events",sensor:"input.sensor",phase:"input.phase"} },
  ], outputs: { force: "push.impulse", level:"lod.level", visible:"visible.visible", layer:"layer.visible", contacts:"match.contacts" }};
  const values = {a:[0,0,0], b:[0,4,0], force:3, range:10, levels:[2,5], left:2, right:3,
    bounds:{ center:[0,0,0], radius:1 },none:[],sensor:true,phase:"enter"};
  const open = () => n.sequence.prepare(JSON.stringify(doc));
  const first = await open().run(values, { record: true });
  assert.deepEqual(first.outputs,{force:[0,3,0],level:1,visible:true,layer:true,contacts:[]});
  doc.steps[3].bind.range = "input.range";
  assert.deepEqual((await open().run(values, { record: true })).outputs, {...first.outputs,level:2});
  const lava = JSON.parse(reference("LavaImpact"));
  lava.inputs.count="integer";
  lava.steps[1].bind.fragments="input.count";
  const context = impactSettings();
  const product = n.sequence.prepare(JSON.stringify(lava), { context });
  assert.equal((await product.run({...impactInputs,count:3}, { record: true })).outputs.scene.instances.length,3);
  assert.deepEqual(context,impactSettings());
});

test("Crossing story handles both routes, failure, deadline, restore and cancellation", async () => {
  const {n} = createReferenceEngine();
  const root = n.sequence.prepare(reference("Crossing"));
  const input = {player:{id:"traveller"},bridge:{id:"bridge"},tunnel:{id:"tunnel"},ledge:{id:"ledge"},seconds:4};
  let frame = 0;
  for (const route of ["bridge", "tunnel", "ledge", "deadline", "cancel", "restore"]) {
    const s = root.fork(), pending = s.run(input);
    await settle();
    assert.equal(n.schedule.pendingTimers(),1);
    if (route === "restore" || route === "cancel") {
      n.schedule.advance({operationId:route,delta:1});
      const record = JSON.parse(JSON.stringify(s.snapshot()));
      s.cancel();
      await assert.rejects(pending,{name:"AbortError"});
      if (route === "restore") {
        const restored = root.fork().restore(record);
        await settle();
        n.schedule.advance({operationId:"resume",delta:3});
        assert.equal((await restored).route,"deadline");
      }
    } else {
      if (route === "deadline") n.schedule.advance({operationId:"expired",delta:4});
      else activateValve(n,{player:input.player,valve:input[route]},frame+=3);
      assert.equal((await pending).route,route);
    }
    assert.equal(n.schedule.pendingTimers(),0);
  }
});

function inputSamples() {
  const transform = {position:{x:0,y:0,z:0},orientation:{x:0,y:0,z:0,w:1}};
  const samples = [
    down => sampleDesktop({use:down,targetId:"door"}),
    down => sampleTouch({contact:down,targetId:"door"}),
    down => sampleGamepad({axes:[0,0],buttons:[{},{},{pressed:down}]},{targetId:"door"}),
    down => sampleWebXR({ getViewerPose:()=>({transform}),getPose:()=>({transform}),
      session:{inputSources:[{handedness:"right",targetRaySpace:{},gamepad:{buttons:[{pressed:down}],axes:[]}}]} },
      {},{resolve:()=>"door"}),
    down => sampleOpenXR({head:{tracked:true},hands:{right:{select:down,targetId:"door"}}}),
  ];
  return samples;
}

test("desktop, touch, gamepad, WebXR and OpenXR reach the same activation with a stable player ID", async () => {
  const samples = inputSamples();
  const e = createReferenceEngine();
  e.installKit(createXRRigKit({playerId:"pilot"}));
  const {n} = e;
  const doc = JSON.parse(reference("Crossing")).definitions[0];
  doc.steps[0].bind.hand = "input.hand";
  doc.inputs.hand = "string";
  const s = n.sequence.prepare(JSON.stringify(doc));
  const input = {player:{id:"pilot"},target:{id:"door"},hand:"right"};
  for (const sample of samples) {
    const pending = s.run(input);
    await settle();
    n.xrRig.update(sample(true));
    n.xrRig.update(sample(false));
    const {event} = await pending;
    assert.deepEqual([event.type,event.playerId,event.interactorId,event.targetId],["activate","pilot","right","door"]);
  }
  const old = s.run(input);
  await settle();
  const id = s.operationId("route");
  s.cancel();
  await assert.rejects(old);
  const next = s.run(input);
  await settle();
  n.sequence.dispatch("interaction.activate",{playerId:"pilot",interactorId:"right",targetId:"door"},{operationId:id});
  n.xrRig.update(sampleDesktop({targetId:"door",grab:true}));
  n.xrRig.suspend();
  await settle();
  assert.equal(s.inspect().state,"running");
  s.cancel();
  await assert.rejects(next);
});

test("the previous catalog restores exact kit state, with identity and content checks intact", () => {
  const {n} = createReferenceEngine();
  const api = n.physicsContactNormal;
  const current = api.getSnapshot(), previous = structuredClone(current);
  previous.metadata.manifestFingerprint = "sha256:522a5e5462e92680224ba9936da4a8dc3405dc175a2d39e50911121520f7318a";
  assert.deepEqual(api.loadSnapshot(previous), current);
  assert.throws(() => api.loadSnapshot({...previous, id:"other"}));
  assert.throws(() => api.loadSnapshot({...previous, sequence:10}));
  previous.metadata.manifestFingerprint = "unknown";
  assert.throws(() => api.loadSnapshot(previous));
  assert.deepEqual(api.getSnapshot(), current);
});

test("a failed race branch releases its resources before the next success", async () => {
  const engine = createEngine();
  const cancelled = [];
  let complete;
  const operation = id => ({
    id, version:"1", inputs:{}, outputs:{value:"object"},
    async execute(_, run) {
      const handle = run.watch(done => {
        if (id === "accept") complete = done;
        return {cancel: () => cancelled.push(id)};
      });
      if (id === "reject") throw Error("branch unavailable");
      return {value:await run.wait(handle)};
    },
  });
  engine.installKit(defineRuntimeKit({id:"routes", operations:["accept","reject"].map(operation)}));
  const doc = {id:"Pick",version:"1",flow:"FirstSuccess",inputs:{},
    steps:["accept","reject"].map(id => ({id,use:id})), outputs:{picked:"winner.id",value:"result.value"}};
  const run = engine.n.sequence.prepare(JSON.stringify(doc));
  const pending = run.run({});
  await settle();
  assert.deepEqual(cancelled,["reject"]);
  complete({ok:true});
  complete({ok:false});
  assert.deepEqual(await pending,{picked:"accept",value:{ok:true}});
  assert.deepEqual(cancelled,["reject","accept"]);
});

test("every parent / child flow pair preserves nested phases and output", async () => {
  const modes = ["Linear", "All", "FirstFinished", "FirstSuccess", "Choice"];
  const chain = (id, flow, operation) => {
    const selected = !["Linear","All"].includes(flow);
    const step = (id, use, bind, phase = "during") => ({id,use,bind,phase});
    return {
      id, version:"1", flow, inputs:{x:"number", route:"string"},
      ...(flow === "Choice" && {choose:"input.route"}),
      steps:[
        step("begin","add",{x:"input.x"},"before"),
        ...["one","two"].map(name => step(name, operation,
          {x:"begin.x", ...(operation === "inside" && {route:"input.route"})})),
        step("end","add",{x:selected ? "result.x" : "one.x"},"after"),
      ],
      outputs:{x:"end.x"},
    };
  };
  const sequence = createSequence({resolve: id => id === "add" ? add : null});
  for (const parent of modes) for (const child of modes) {
    const doc = {...chain("outside",parent,"inside"), definitions:[chain("inside",child,"add")]};
    const inputs = {x:0,route:"two"};
    const result = await sequence.run(doc, inputs, {record:true});
    assert.deepEqual(result.outputs,{x:5},parent + "/" + child);
    assert.deepEqual((await sequence.reproduce(result.receipt)).outputs,result.outputs);
  }
});

test("receipt integrity, context, dependencies and output drift", async () => {
  let revision = "1", offset = 1;
  const api = createSequence({resolve: () => ({...add, fingerprint:revision,
    execute: ({x}, run) => ({x:x + offset + run.context.bias})})});
  const options = {context:{bias:3}};
  const prepared = api.prepare(seq, options);
  const {outputs,receipt} = await prepared.run({x:1},{record:true});
  assert.deepEqual(outputs, await api.run(seq,{x:1},options));
  assert.deepEqual(outputs,(await api.reproduce(receipt)).outputs);
  for (const patch of [{output:"changed"},{inputs:{x:0}},{dependencies:[]},{trace:[]}])
    await assert.rejects(api.reproduce({...receipt,...patch}),/integrity/);
  await assert.rejects(api.reproduce(receipt,{context:{bias:0}}),/Incompatible/);
  revision = "2";
  await assert.rejects(api.reproduce(receipt),/Incompatible/);
  assert.throws(()=>prepared.fork(),/identity changed/);
  revision = "1";
  offset++;
  await assert.rejects(api.reproduce(receipt),/drift/);
});

test("particle data and explicit playback are independent of recording", async () => {
  const { n } = createReferenceEngine();
  const scene = (await n.sequence.run(reference("LavaImpact"),impactInputs,
    {context:impactSettings()})).scene;
  const effect = scene.effects[0];
  assert.equal(effect.instanceId,undefined);
  const doc = { id:"Play",version:"1",inputs:{effect:"object", target:"object"},
    steps:[{id:"play",use:"effects.play",bind:{effect:"input.effect",target:"input.target"}}],
    outputs:{ launch:"play.result" } };
  const {launch} = await n.sequence.run(doc,{effect,target:{position:effect.origin}});
  assert.equal(launch.kind,"particles");
  assert(launch.instanceId);
});

test("10000 waiting instances, 3000 ticks, one targeted wake and complete cleanup", async () => {
  const engine = createEngine(), {n} = engine;
  let callbacks = 0;
  engine.installKit(defineRuntimeKit({id:"door",operations:[{
    id:"door.open",version:"1",inputs:{id:"integer"},outputs:{},
    async execute({id}, run) {
      await run.wait(run.watchEvent("open", event => {
        callbacks++;
        return event.id === id;
      }, {field:"id",value:id}));
      return {};
    },
  }]}));
  const prepared = n.sequence.prepare({id:"wait",version:"1",inputs:{id:"integer"},
    steps:[{id:"wait",use:"door.open",bind:{id:"input.id"}}],outputs:{}});
  const before = process.memoryUsage().heapUsed;
  const runs = Array.from({length:10000},()=>prepared.fork());
  const jobs = runs.map((s,id)=>s.run({id}));
  const all = Promise.allSettled(jobs);
  await settle();
  assert.equal(n.realtime.events.listenerCount(),10000);
  const heap = process.memoryUsage().heapUsed - before;
  const start = performance.now();
  for (let i=0;i<3000;i++) engine.tick(1/60);
  const ms = performance.now() - start;
  assert.equal(callbacks,0);
  n.sequence.dispatch("open",{id:2345});
  n.sequence.dispatch("open",{id:2345});
  await jobs[2345];
  assert.equal(callbacks,1);
  for (const session of runs) session.cancel();
  const results = await all;
  assert.equal(results.filter(r=>r.status==="fulfilled").length,1);
  assert.equal(n.realtime.events.listenerCount(),0);
  console.log({ waiting:10000, ticks:3000, heap, ms, callbacks });
});

test("Realtime delivers every input, impact and sensor entry once with optional Sequence", () => {
  for (const sequence of [false, true]) {
    const e = createReferenceEngine({ sequence });
    e.installKit(createXRRigKit({playerId:"pilot"}));
    const { n } = e, events = n.realtime.events, seen = [];
    assert.equal(Boolean(n.sequence),sequence);
    if (sequence) {
      assert.equal(n.sequence.subscribe,events.subscribe);
      assert.equal(n.sequence.dispatch,events.dispatch);
    }
    const stops = ["interaction.activate","interaction.cancel","physics.impact","physics.sensor.enter"]
      .map(type => events.subscribe(type, event => seen.push(event)));
    let frame = 0;
    for (const sample of inputSamples()) {
      const send = down => {
        const input = {...sample(down),frame:++frame};
        n.xrRig.update(input);
        assert(n.xrRig.update(input).duplicate);
      };
      send(true);
      send(false);
      send(true);
      n.xrRig.update({frame:++frame,head:{tracked:false}});
      const lost = n.xrRig.snapshot();
      n.xrRig.suspend();
      n.xrRig.restore(lost);
      send(true);
      send(false);
      send(true);
      send(false);
    }
    const interaction = seen.map(({type,payload:p}) => [type,p.playerId,p.interactorId,p.targetId]);
    assert.deepEqual(interaction, inputSamples().flatMap(() =>
      ["activate","cancel","activate"].map(action=>["interaction."+action,"pilot","right","door"])));
    const landing = {operationId:"floor",body:{position:{x:0,y:1,z:0},velocity:{x:0,y:-10,z:0}}};
    n.worldContact.resolve(landing);
    n.worldContact.resolve(landing);
    enterCrater(n,eruptionInputs());
    assert.deepEqual(seen.slice(interaction.length).map(item=>item.type),["physics.impact","physics.sensor.enter"]);
    stops.forEach(off=>off());
    assert.equal(events.listenerCount(),0);
  }
});

test("Schedule publishes once across late Sequence installation and reentrant cancellation", () => {
  const {n,installKit} = createEngine({sequence:false,kits:[createScheduleKit({cycles:[{id:"beat",interval:1}]})]});
  const {events} = n.realtime;
  const seen = [];
  const unsubscribe = events.subscribe("schedule.cycle", () => {
    seen.push("cycle");
    events.dispatch("nested");
    remove();
  });
  const remove = events.subscribe("schedule.cycle", () => assert.fail("cancelled recipient"));
  const nested = events.subscribe("nested", () => seen.push("nested"));
  const frame = {operationId:"first",delta:1};
  n.schedule.advance(frame);
  n.schedule.advance(frame);
  installKit(createSequenceKit());
  assert.equal(n.sequence.subscribe, events.subscribe);
  n.schedule.advance({operationId:"second",delta:1});
  assert.deepEqual(seen,["cycle","nested","cycle","nested"]);
  unsubscribe(); nested();
  assert.equal(events.listenerCount(),0);
});

test("reproduction rejects changed code with identical IDs, versions and outputs before invocation", async () => {
  let calls = 0;
  const original = x => { calls++; return { x:x.x + 1 }; };
  const replacement = ({x}) => { calls++; return { x:1 + x }; };
  const make = execute => createEngine({ kits:[defineRuntimeKit({
    id:"counter", operations:[{...add,execute}],
  })] }).n.sequence;
  for (const explicit of [null,"unchanged"]) {
    let fn = original;
    const api = createSequence({ resolve:id => id === "child" ? seq :
      {...add, fingerprint:explicit, execute:fn} });
    const session = api.prepare(parent);
    const {receipt} = await session.run({x:1},{record:true});
    const before = calls;
    fn = replacement;
    await assert.rejects(api.reproduce(receipt),/Incompatible/);
    await assert.rejects(session.reproduce(receipt),/identity changed/);
    assert.equal(calls,before);
  }
  const {receipt} = await make(original).run(seq,{x:1},{record:true});
  const before = calls;
  await assert.rejects(make(replacement).reproduce(receipt),/Incompatible/);
  assert.equal(calls,before);
  assert.deepEqual((await make(original).reproduce(receipt)).outputs,{x:2});
  const opaque = make(original.bind(null));
  await assert.rejects(opaque.run(seq,{x:1},{record:true}),/opaque operation/);
  assert.equal(calls,before+1);
});
