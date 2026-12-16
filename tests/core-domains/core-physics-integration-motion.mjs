import assert from "node:assert/strict";
import { resolveIntents } from "nexusengine/domains/physics/integration";
const b={actorId:"a",bodyId:"b",generation:1,epoch:0};
const input=sequence=>({...b,sequence,velocity:{x:sequence,y:0,z:0}});
assert.throws(()=>resolveIntents([b,{...b,actorId:"z"}],[]),/duplicate/);
const draft=resolveIntents([b],[input(7),input(2),input(7)]);
assert.deepEqual(draft.velocities.get("b"),[7,0,0]);
assert.equal(resolveIntents([b],[input(7)],draft.next).velocities.size,0);
for (const patch of [{generation:2},{velocity:[1,NaN,1]},{velocity:[2,0,0]},{actorId:"z"}])
  assert.throws(()=>resolveIntents([b],[{...input(7),...patch}],draft.next));
