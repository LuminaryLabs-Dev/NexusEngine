import assert from "node:assert/strict";
import { createEngine, defineRuntimeKit } from "nexusengine";
let installs = 0;
const calls = [];
const engine = createEngine({ runtime:{ providers:{ demo: () => defineRuntimeKit({
  id:"demo", install(){ installs++; },
  operations: ["panel","entity"].map(name => ({
    id:"demo." + name, version:"1", inputs:{value:"string"}, outputs:{},
    execute({value}) { calls.push([name,value]); return {}; },
  })),
}) } } });
const api = engine.n.sequence;
const doc = { id:"deployment", version:"1", inputs:{}, outputs:{ id:"load.id" },
  steps:[{id:"load", use:"runtime.installKit", config:{ id:"demo" }}] };
assert(!api.lint({...doc, steps:[{...doc.steps[0], config:{id:"unknown"}}]}).ok);
assert(api.lint(doc).ok);
assert.equal(installs,0);
assert.deepEqual(await api.run(doc), {id:"demo"});
await api.run(doc);
assert.equal(installs,1);
const session = api.prepare({id:"actions", version:"1", flow:"Linear", inputs:{name:"string"},outputs:{},
  steps:["panel","entity"].map(id => ({id,use:"demo."+id,bind:{value:"input.name"}}))});
const done = new Promise((resolve,reject) => {
  const stop = session.bindTrigger("enter", payload => ({name:payload}), error => {
    stop();
    if (error) reject(error);
    else resolve();
  });
});
api.dispatch("enter","dock");
await done;
assert.deepEqual(calls,[["panel","dock"],["entity","dock"]]);
