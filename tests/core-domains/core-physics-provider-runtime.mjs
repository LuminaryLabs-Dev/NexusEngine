import assert from "node:assert/strict";
import { createEngine } from "nexusengine";
import { createPhysicsContractsDomain, createPhysicsBodyDomain } from "nexusengine/domains/physics";

const { n } = createEngine({kits:[...createPhysicsContractsDomain(),...createPhysicsBodyDomain()]});
const api = n.physicsProviderContract;
const fixedDelta = 1/120, options = {fixedDelta};
const zero = [0,0,0];
const bodies = ["a","b"].map(id=>({revision:1,body:n.physicsBodyState.normalize({
  identity:{id},type:{kind:"dynamic"},sleep:{allowSleep:false}
})}));
const joints = [{constraint:{id:"j",bodyA:"a",bodyB:"b",type:"fixed",breakPolicy:{enabled:true}},status:"enabled"}];
const colliders = ["a","b"].map(id=>({
  collider:{identity:{id},attachment:{bodyId:id,shapeId:id},material:{materialId:id},sensor:{enabled:false}},
  shape:{type:"box",id},material:{id}
}));
const initial = {bodies:[],frame:{stepId:-1,contacts:[],events:[],bodies:[]}};
let state = structuredClone(initial), fault = "", disposed = 0;
// Inject failures after the backend has already changed its private world.
const backend = {
  id:"fixture",version:"1",deterministic:true,
  capabilities:{constraints:["fixed"],projectedConstraints:["motor"],shapes:["box"],queries:["raycast"],
    breakMeasurement:"native-joint-impulse"},
  initialize:()=>({providerId:"fixture",ready:true}),
  syncBodies(rows) {state.bodies = rows;},
  syncColliders(rows) {state.colliders = rows; if (fault==="sync") throw Error("sync");},
  syncConstraints(rows) {state.joints = rows;},
  submitMotionRequests(rows) {state.motions = rows;},
  step(clock) {
    const p = {id:"ab",colliderA:"a",colliderB:"b",bodyA:"a",bodyB:"b",sensor:false,
      points:[{normal:[1,0,0],point:zero}]};
    const event = {...p,type:clock.stepId ? "contact.stay" : "contact.enter"};
    const m = {id:"j",tickId:clock.stepId,force:5,torque:0};
    state.frame = structuredClone({...clock,bodies:state.bodies.map(r=>r.body),contacts:[p],events:[event],measurements:[m]});
    const frame = state.frame;
    if (fault) fault(frame);
    return frame;
  },
  getFrame:()=>state.frame,
  getSnapshot:()=>state,
  loadSnapshot(value) {state = value;},
  query:()=>({id:"a"}),
  reset() {state = structuredClone(initial);},
  dispose() {disposed++;}
};
assert.throws(()=>api.negotiateRuntime({...backend,query:undefined},options),/missing query/);
assert.throws(()=>api.negotiateRuntime(backend,{fixedDelta:0}));
assert.throws(()=>api.negotiateRuntime(backend,{...options,constraints:["motor"]}));
assert.throws(()=>api.negotiateRuntime(backend,{...options,fallback:"silent"}));
assert.deepEqual(api.negotiateRuntime(backend,{...options,fallback:"projected",constraints:["motor"]}).projected,["motor"]);
const provider = api.createRuntimeProvider(backend,options);
provider.getProfile().native.length = 0;
assert.deepEqual(provider.getProfile().native,["fixed"]);
assert.throws(()=>provider.getSnapshot());
assert.deepEqual(provider.initialize(),provider.initialize());
const sync = (links=joints)=>{
  provider.syncBodies(bodies);
  provider.syncColliders(colliders);
  provider.syncConstraints(links);
};
const pristine = provider.getSnapshot();
fault = "sync";
assert.throws(()=>sync(),/sync/);
fault = "";
assert.deepEqual(provider.getSnapshot(),pristine);
for (const patch of [{type:"motor"},{bodyA:"missing"}]) {
  assert.throws(()=>sync([{...joints[0],constraint:{...joints[0].constraint,...patch}}]));
  assert.deepEqual(provider.getSnapshot(),pristine);
}
sync();
const before = provider.getSnapshot();
const step = stepId => {
  provider.submitMotionRequests([{bodyId:"b",acceleration:zero,force:zero}]);
  return provider.step({stepId,deltaSeconds:fixedDelta});
};
for (fault of [
  f=>f.stepId++, f=>f.bodies.pop(), f=>f.bodies[0].mass.kilograms++,
  f=>f.measurements.pop(), f=>f.measurements[0].tickId++, f=>f.measurements[0].torque=-1,
  f=>f.measurements.push(f.measurements[0]), f=>f.contacts[0].bodyA="missing",
  f=>f.events.pop(), f=>f.events[0].type="contact.stay", f=>f.events.push(f.events[0]),
  f=>f.contacts[0].points[0].normal=[0,0,0], f=>f.bodies[1].velocity.linear[2]=Infinity
]) {
  assert.throws(()=>step(0));
  assert.deepEqual(provider.getSnapshot(),before);
}
fault = "";
const output = step(0);
output.bodies[0].pose.position[0] = 30;
assert.equal(provider.getFrame().bodies[0].pose.position[0],0);
const saved = provider.getSnapshot();
const replay = step(1);
assert.equal(replay.events[0].type,"contact.stay");
provider.loadSnapshot(JSON.parse(JSON.stringify(saved)));
assert.deepEqual(step(1),replay);
for (const mutate of [s=>s.nextStepId++, s=>s.payload.bodies.pop(),s=>s.colliders.pop(),s=>s.joints.pop()]) {
  const copy = structuredClone(saved);
  mutate(copy);
  assert.throws(()=>provider.loadSnapshot(copy));
  assert.deepEqual(provider.getFrame(),replay);
}
assert.throws(()=>provider.query({type:"sweep"}));
assert.deepEqual(provider.query({type:"raycast"}),{id:"a"});
provider.reset();
assert.deepEqual(provider.getSnapshot(),pristine);
assert.equal(provider.dispose(),true);
assert.equal(provider.dispose(),false);
assert.equal(disposed,1);
assert.throws(()=>provider.initialize());
console.log("Physics runtime profile negotiation, scene transactions, frame integrity and replay passed");
