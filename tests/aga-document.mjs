import test from "node:test";
import assert from "node:assert/strict";
import { createFactoryService } from "../src/core-domains/factory/services.js";
const ports = { state: "integer" };
const increment = {
  id: "increment",
  version: "1",
  inputs: ports,
  outputs: ports,
  execute: ({ state }) => ({ state: state + 1 }),
};
const def = {
  id: "watch",
  kind: "producer",
  version: "1",
  inputs: ports,
  outputs: ports,
  steps: [
    {
      id: "bell",
      use: "increment",
      version: "1",
      bind: { state: "input.state" },
    },
  ],
  publish: { state: "bell.state" },
};
const engine = createFactoryService((id) =>
  id === increment.id ? increment : null,
);
test("document mapped output survives fork, replay and state resume", async () => {
  const session = engine.openDocument(JSON.stringify(def)),
    run = session.evolving(0);
  const { receipt } = await run.step();
  assert.deepEqual((await session.fork().reproduce(receipt)).outputs, {
    state: 1,
  });
  assert.equal((await session.evolving(run.read()).step()).outputs.state, 2);
});
test("bad ports, versions, recursive references and executable data fail closed", () => {
  for (const delta of [
    { kind: "x" },
    { execute: "x" },
    { publish: { state: "bad.key" } },
    { steps: [{ ...def.steps[0], version: "5" }] },
  ])
    assert.throws(() =>
      engine.openDocument(JSON.stringify({ ...def, ...delta })),
    );
  assert.throws(() =>
    createFactoryService(() => def).openDocument(JSON.stringify(def)),
  );
});
