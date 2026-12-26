import test from "node:test";
import assert from "node:assert/strict";
import { createSequence } from "nexusengine/domains/runtime/sequence";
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
  const s = createSequence({resolve: () => ({
    ...spec,
    id: "add",
    execute: ({ state, by }) => ({ state: state + by }),
  })}).prepare(def);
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

test("Independent actor sessions retain replay identity and reject provider changes", async () => {
  let fingerprint="first";
  const ports={inputs:{n:"integer"},outputs:{n:"integer"},version:"1"};
  const s=createSequence({resolve: ()=>({...ports,id:"step",fingerprint,execute:async({n})=>({n:n+1})})}).prepare({
    ...ports,id:"agent",steps:[{id:"job",use:"step",version:"1",bind:{n:"input.n"}}],publish:{n:"job.n"}
  });
  const peers=Array.from({length:12},()=>s.fork());
  const runs=await Promise.all(peers.map((p,n)=>p.run({n},{record:true})));
  for(const [n,r] of runs.entries()){
    assert.equal(r.outputs.n,n+1);
    assert.deepEqual((await s.reproduce(r.receipt)).outputs,r.outputs);
    assert.equal(peers[n].inspect().last.output.n,n+1);
  }
  fingerprint="second";
  assert.throws(()=>s.fork(),/identity changed/);
});
