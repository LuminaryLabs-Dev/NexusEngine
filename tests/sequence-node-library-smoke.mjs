import assert from "node:assert/strict";
import { createEngine, defineRuntimeKit } from "nexusengine";

const engine = createEngine();
const sequence = engine.n.sequence;
let calls = 0;
const op = {
  id: "counter.next", version: "1", inputs: { value:"integer" }, outputs:{ value:"integer" },
  validateConfig({ increment }) {
    if (!Number.isInteger(increment)) throw TypeError("Expected integer increment");
  },
  execute({ value }, run) { calls++; return { value: value + run.config.increment }; },
};
engine.installKit(defineRuntimeKit({ id: "counter", operations:[op] }));
const doc = { id:"sample", version:"1", inputs:op.inputs,
  steps:[{ id:"next", use:op.id, bind:{value:"input.value"}, config:{ increment:1 } }],
  outputs:{ value:"next.value" } };
assert.equal(sequence.lint(doc).ok, true);
for (const patch of [{ use:"absent" }, { version:"2" }, { bind:{} }, { bind:{value:"input.no"} },
    { config:{ increment:"2" } }, { after:["missing"] }, { after:["next"] }, { repeat:257 }]) {
  const invalid = { ...doc, steps:[{...doc.steps[0], ...patch}] };
  const { ok, diagnostics } = sequence.lint(invalid);
  assert.equal(ok, false);
  assert.equal(diagnostics[0].step, "next");
  assert.equal(diagnostics[0].operation, invalid.steps[0].use);
  if (patch.bind) assert.equal(diagnostics[0].binding, "value");
  assert.throws(() => sequence.prepare(JSON.stringify(invalid)));
}
assert.equal(sequence.lint(doc, { inputs:{ value:"bad" } }).ok,false);
assert.equal(sequence.lint({...doc, execute: () => 0}).ok,false);
assert.equal(calls, 0);
assert.deepEqual(await sequence.run(doc,{ value:1 }), { value:2 });
assert.equal(calls, 1);
