import assert from "node:assert/strict";
import * as p from "nexusengine/domains/physics/provider";
import {createPhysicsProviderContractKit} from "nexusengine/domains/physics/contracts";
import {host} from "./core-physics-qualification-host.mjs";
assert.equal(createPhysicsProviderContractKit,p.createPhysicsProviderContractKit);
const {n}=host(), registry=n.physicsProviderRegistry.createProviderRegistry();
let failure="",disposed=0;
function backend(id) {
  return {id,version:"1",deterministic:true,capabilities:{shapes:["box"],queries:["raycast"],constraints:["fixed"],
    projectedConstraints:["motor"],breakMeasurement:"core-projected-joint-impulse"},
    initialize(){if (failure==="start") throw Error("start");return {ready:true,providerId:id};},
    syncBodies(){},syncColliders(){},syncConstraints(){},submitMotionRequests(){},step(){throw Error("lost");},
    getFrame(){return {stepId:-1,contacts:[],events:[],bodies:[]};},reset(){},query(){},
    getSnapshot(){return {};},loadSnapshot(){if (failure==="restore") throw Error("restore");},dispose(){disposed++;}};
}
const original=n.physicsProviderContract.getSnapshot();
assert.throws(()=>n.physicsProviderContract.loadSnapshot({...original,contractRevision:-1}));
assert.throws(()=>n.physicsProviderContract.loadSnapshot({...original,garbage:true}));
assert.deepEqual(original,n.physicsProviderContract.getSnapshot());
const versions=p.createProviderRegistry();
versions.register(backend("v"),{environments:["browser"]});
versions.register({...backend("v"),version:"2"},{environments:["node"]});
assert.equal(p.selectProvider(versions.list(),{environment:"node"}).profile.version,"2");
assert.throws(()=>versions.remove("v"),/version/);
assert.throws(()=>versions.open({environment:"invalid"}));
versions.dispose();
for(const order of [[undefined,"alpha"],["alpha",undefined]]) {
  const tied=p.createProviderRegistry();
  for(const version of order) tied.register({...backend("same"),version});
  assert.equal(p.selectProvider(tied.list()).profile.version,null);
  tied.dispose();
}
const declared=backend("declared");
declared.capabilities.environments=["node"];
versions.register(declared);
declared.capabilities.environments=["browser"];
assert.throws(()=>versions.open({environment:"node"}),/changed provider/);
versions.dispose();
disposed=0;
const a=backend("a"),b=backend("b");
registry.register(b); registry.register(a); registry.register(a);
assert.equal(registry.list().length,2);
assert.equal(p.selectProvider(registry.list(),{preferred:"b"}).id,"b");
assert.throws(()=>registry.register({...backend("async"),async loadSnapshot(){}}),/async/);
assert.throws(()=>p.selectProvider(registry.list(),{version:"2"}));
assert.throws(()=>registry.register(backend("a")));
assert.throws(()=>registry.register({...a,id:"c",query:null}));
assert.throws(()=>p.selectProvider(registry.list(),{native:["motor"]}));
assert.throws(()=>p.selectProvider(registry.list(),{shapes:["mesh"]}));
assert.throws(()=>p.selectProvider(registry.list(),{fixedDelta:0}));
const active=registry.open({projected:true,constraints:["motor"]});
assert.equal(active.id,"a");
assert.throws(()=>registry.remove("a"));
const snapshot=active.capture();
const step=r=>{r.submitMotionRequests([]);return r.step({stepId:0,deltaSeconds:1/120});};
assert.equal(p.withFallback(active,step,()=>"retry"),"retry");
assert.deepEqual(active.capture(),snapshot);
failure="restore";
assert.throws(()=>p.withFallback(active,step,()=>assert.fail()),AggregateError);
assert.equal(active.health().phase,"failed");
failure="";active.restore(snapshot);
assert(active.dispose());
assert(!active.dispose());
registry.register(backend("a"));
const replacement=registry.open();
assert.throws(()=>active.run(()=>{}));
assert(replacement.health().ready);
assert.deepEqual(replacement.profile,replacement.capture().profile);
const escaped=replacement.run(r=>r.reset);
assert.throws(()=>escaped(),/expired/);
assert.throws(()=>replacement.run(()=>{throw Error("fault");}));
assert.throws(()=>replacement.run(r=>r.reset(),true),/unavailable/);
replacement.dispose();
failure="start";
assert.throws(()=>registry.open(),/start/);
assert.equal(registry.health("b").phase,"failed");
registry.dispose();assert.equal(disposed,3);
const other=p.createProviderRegistry();
other.register({...backend("reentrant"),initialize(){other.remove("reentrant");}});
assert.throws(()=>other.open(),/in use/);
