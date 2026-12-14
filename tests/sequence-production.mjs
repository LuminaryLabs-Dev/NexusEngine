import test from "node:test";
import assert from "node:assert/strict";
import {
  createComposition,
  createSequenceNodeRuntime,
} from "nexusengine/domains/runtime/sequence";
import {
  createFactoryService,
  createFactoryKit,
} from "nexusengine/domains/factory";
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
  assert.equal(createFactoryKit({ resolve }).metadata.domainPath, "n:factory");
  const f = createFactoryService(resolve),
    s = f.open("parent");
  const a = await s.produce({ x: 2 });
  assert.equal(a.outputs.x, 4);
  assert.deepEqual(
    (await s.produce({ x: 2 })).trace.map((t) => t.action),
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
  assert.deepEqual((await f.produce(swapped, { x: 2 })).outputs, a.outputs);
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
    assert.throws(() => createComposition(d, resolve));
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
  const s = createComposition(d, (id) =>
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
  );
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
  const s = createComposition(seq, () => ({
    ...add,
    execute: () => new Promise((r) => (release = r)),
  }));
  const p = s.run({ x: 2 });
  await new Promise((r) => setTimeout(r, 5));
  s.cancel();
  release({ x: 11 });
  await assert.rejects(p);
  assert.equal(s.inspect().last, null);
});
test("failed siblings cannot publish and duplicate mount rejected", () => {
  for (const mode of ["all", "any", "race"]) {
    const r = createSequenceNodeRuntime();
    const root = r.mount(
      {
        type: "flow",
        id: "root",
        data: {},
        completionMode: mode,
        children: [
          { id: "bad", type: "flow", completionMode: "manual" },
          {
            id: "wait",
            type: "waitForEvent",
            listen: ["go"],
            write: { "root.data.flag": true },
          },
        ],
      },
      { autoStart: true },
    );
    assert.throws(() => r.mount({ id: "wait", type: "flow" }));
    r.fail("bad");
    r.dispatch("go");
    assert.equal(root.state, "failed");
    assert.equal(root.children[1].state, "cancelled");
    assert.equal(root.data.flag, undefined);
  }
});

import { createEngine } from "nexusengine";
import {createDataKit} from "nexusengine/domains/runtime/data";
import { createSequenceKit } from "nexusengine/domains/runtime/sequence";
test("installed domains expose executable services and registered producer", async () => {
  const e = createEngine();
  e.installKit(createSequenceKit());
  e.installKit(createDataKit());
  e.installKit(createFactoryKit({ resolve }));
  assert(e.n.ownersOf("n:factory").includes("factory-kit"));
  assert.equal((await e.n.factory.produce("parent", { x: 4 })).outputs.x, 6);
});
test("cancellation releases even a noncooperative provider", async () => {
  const s = createComposition(seq, () => ({
    ...add,
    execute: () => new Promise(() => {}),
  }));
  const p = s.run({ x: 1 });
  await new Promise((r) => setTimeout(r, 5));
  s.cancel();
  await assert.rejects(p);
});
