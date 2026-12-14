import test from "node:test";
import assert from "node:assert/strict";
import { createFactoryService } from "nexusengine/domains/factory";
test("Carry forward committed output, reject conflicting updates and reproduce", async () => {
  const spec = {
    version: "1",
    inputs: { state: "integer", by: "integer" },
    outputs: { state: "integer" },
  };
  const def = {
    ...spec,
    id: "sum",
    steps: [
      {
        id: "a",
        use: "add",
        version: "1",
        bind: { state: "input.state", by: "input.by" },
      },
    ],
    publish: { state: "a.state" },
  };
  const s = createFactoryService(() => ({
    ...spec,
    id: "add",
    execute: ({ state, by }) => ({ state: state + by }),
  })).open(def);
  assert.throws(() => s.evolving(0, "unknown"));
  const a = s.evolving(1),
    pending = a.step({ by: 2 });
  await assert.rejects(a.step({ by: 99 }));
  await pending;
  await assert.rejects(a.step({ state: 8, by: 1 }));
  await assert.rejects(a.step({ by: "bad" }));
  assert.equal(a.read(), 3);
  const b = await a.step({ by: 4 });
  assert.equal(a.read(), 7);
  assert.equal((await s.reproduce(b.receipt)).outputs.state, 7);
});
