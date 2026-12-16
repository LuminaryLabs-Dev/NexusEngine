import assert from "node:assert/strict";
import {host,boot,p} from "./core-physics-qualification-host.mjs";
import * as r from "nexusengine/domains/physics/recovery";
const b={id:"b",position:[0,0,0],velocity:[0,0,0]};
for(const more of [{velocity:[0,NaN,0]},{rotation:[0,0,0,0]},{rotation:[0,0,0,2]}])
  assert.throws(()=>r.detectInvalidState({bodies:[{...b,...more}]}));
assert.throws(()=>r.detectInvalidState({bodies:[b],contacts:[{a:"a",b:"b"}]}));
const bounds={min:[-1,-1,-1],max:[1,1,1]};
for (let axis=0;axis<3;axis++) for(const sign of [-1,1]) {
  const p=[0,0,0]; p[axis]=sign;
  assert(!r.boundaryTransition(p,bounds).outside);
  p[axis]*=1.1;
  assert.equal(r.boundaryTransition(p,bounds).event,"exit");
  assert.equal(r.boundaryTransition(p,bounds,true).event,null);
  assert.equal(r.boundaryTransition([0,0,0],bounds,true).event,"enter");
}
const link={bodyId:"b",epoch:1,generation:1},req={...link,approved:true,id:"r",sequence:0,position:[0,0,0]};
const first=r.respawnRequest(link,req);
assert(first.apply && !r.respawnRequest(link,req,first.receipt).apply);
assert.throws(()=>r.respawnRequest(link,{...req,generation:0}));
const failure=r.failureReceipt({},"restore",new AggregateError(Array(12).fill(Error("x".repeat(1000))),"z".repeat(2000)));
assert(failure.fatal && failure.reason.length===1024 && failure.causes.length===8 && failure.causes[0].length===512);
const engine=host(),n=boot(engine);
const binding={actorId:"actor",objectId:"avatar",bodyId:"b",generation:1,epoch:0};
n.object.register({id:"avatar"});
n.actor.register({id:"actor",embodimentId:"avatar"});
n.physicsBodyRegistry.defineBody({operationId:"define",body:{identity:{id:"b"}}});
const pipeline=p.createPhysicsPipeline(engine,{worldId:"test",links:[binding],gravity:[0,0,0]});
const request={...req,...binding,position:[7,2,4]};
const contract=n.physicsSoftRespawnContract;
const approved=contract.respawnRequest(binding,request);
const recovery=contract.simulationRecovery(binding,approved.receipt);
assert.throws(()=>contract.simulationRecovery({...binding,epoch:2},approved.receipt),/stale/);
assert.throws(()=>pipeline.step({respawn:[{...request,actorId:"wrong"}]}),/stale/);
let abort=true;
engine.scheduler.addSystem("simulate",()=>{
  n.softRespawn.recover(recovery);
  if(abort) throw Error("reject recovery");
});
const checkpoint=pipeline.checkpoint();
assert.throws(()=>pipeline.step({respawn:[request]}),/reject recovery/);
assert.equal(pipeline.checkpoint().digest,checkpoint.digest);
abort=false;
pipeline.step({respawn:[request]});
pipeline.step({respawn:[request]});
assert.deepEqual(n.softRespawn.getSubject("actor").position,recovery.point);
assert.equal(n.softRespawn.getState().recoveries,1);
assert.deepEqual(n.physicsBodyRegistry.getBody("b").pose.position,request.position);
