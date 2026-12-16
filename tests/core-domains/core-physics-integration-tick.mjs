import assert from "node:assert/strict";
import {host,boot,p} from "./core-physics-qualification-host.mjs";
const engine=host(),n=boot(engine),r=n.physicsBodyRegistry;
r.defineBody({operationId:"create",body:{identity:{id:"b"},force:{linearImpulse:[1,0,0]}}});
n.actor.register({id:"a",embodimentId:"o"});n.object.register({id:"o"});
const link={actorId:"a",objectId:"o",bodyId:"b",generation:1};
let fault=null;
const pipeline=p.createPhysicsPipeline(engine,{worldId:"fixture",links:[link],fault(phase){
  if (phase===fault) throw Error("fault "+phase);
}});
engine.scheduler.addSystem("simulate",()=>{
  if (fault==="spatialOverwrite") n.spatial.setDescriptor("physics","fixture",{wrong:true});
  if (fault==="later") throw Error("fault later");
  if (fault==="overwrite") r.defineBody({operationId:"foreign",body:{identity:{id:"other"}}});
});
const input={stepId:0,commands:[{...link,epoch:0,id:"walk",sequence:2,velocity:[2,0,0]}]};
const baseline=pipeline.checkpoint();
for (fault of ["body","constraints","proxies","spatial","motion","lifecycle","later","overwrite","spatialOverwrite"]) {
  assert.throws(()=>pipeline.step(input),/fault|late mutation|late Spatial/);
  assert.equal(pipeline.latest(),null);
  assert.equal(pipeline.checkpoint().digest,baseline.digest);
}
fault=null;
const output=pipeline.step(input);
assert.equal(output.receipt.stepId,0);
assert.equal(r.getBody("b").velocity.linear[0],3);
assert.equal(pipeline.step(input),output);
assert.throws(()=>pipeline.step({stepId:0}),/conflicting/);
assert.throws(()=>pipeline.step({stepId:1,commands:[{...input.commands[0],sequence:1}]}),/stale/);
assert.equal(engine.clock.frame,1);
pipeline.restore(baseline);
assert.deepEqual(pipeline.step(input),output);
r.removeBody({operationId:"drop",bodyId:"b"});
r.defineBody({operationId:"recreate",body:{identity:{id:"b"}}});
assert.throws(()=>pipeline.rebind(),/stale/);
assert.throws(()=>pipeline.rebind({links:[link]}),/generation/);
n.actor.register({id:"other",embodimentId:"otherO"});
n.object.register({id:"otherO"});
assert.throws(()=>pipeline.rebind({links:[{...link,actorId:"other",objectId:"otherO"}]}),/generation/);
pipeline.rebind({links:[]});
assert.throws(()=>pipeline.rebind({links:[link]}),/generation/);
pipeline.rebind({links:[{...link,generation:2}]});
assert.throws(()=>pipeline.step({commands:input.commands}),/stale/);
console.log("9 rollback points, replay, recreation and retry");
for (const sampled of [false,true]) {
  const peer=host(),services=boot(peer);
  for (const id of ["a","b","c"]) services.physicsBodyRegistry.defineBody({operationId:id,body:{identity:{id}}});
  const contacts=["b","c"].map(b=>({id:b,a:"a",b,sensor:true,normal:[0,1,0]}));
  const simulation=p.createPhysicsPipeline(peer,{worldId:"permutations",contacts:sampled?()=>contacts:undefined,
    pool:{dispatch(){throw Error("lost during submit");}}});
  const queued=peer.world.pendingMutations();
  const checkpoint=simulation.checkpoint();
  const frame=()=>sampled?{stepId:0}:{stepId:0,contacts};
  const first=simulation.step(frame());
  const digest=simulation.checkpoint().digest;
  contacts.reverse();
  assert.equal(simulation.step(frame()),first);
  simulation.restore(JSON.parse(JSON.stringify(checkpoint)));
  assert.deepEqual(peer.world.pendingMutations(),queued);
  assert.deepEqual(simulation.step(frame()),first);
  assert.equal(simulation.checkpoint().digest,digest);
  await assert.rejects(simulation.stepAsync(),/lost during submit/);
  assert.equal(simulation.failure().phase,"solve");
  assert.equal(simulation.checkpoint().digest,digest);
  assert.equal(simulation.step().receipt.stepId,1);
}
r.transitionBody({operationId:"disable",bodyId:"b",status:"disabled"});
assert.throws(()=>pipeline.step(),/inactive/);
r.transitionBody({operationId:"enable",bodyId:"b",status:"active"});
assert.equal(pipeline.reset([{...link,epoch:1}]),1);
assert.throws(()=>pipeline.latest(0),/expired/);
assert.equal(pipeline.latest(),null);
assert.throws(()=>pipeline.step({commands:input.commands}),/stale/);
r.defineBody({operationId:"wall",body:{identity:{id:"wall"},type:{kind:"static"}}});
const count=n.motion.getState().sequence;
pipeline.step({commands:[{...input.commands[0],epoch:1}],contacts:[{id:"wall",a:"b",b:"wall",normal:[1,0,0],point:[0,0,0]}]});
assert.equal(r.getBody("b").velocity.linear[0],0);
assert(r.getBody("b").velocity.linear[1]<0);
assert.equal(n.motion.getState().sequence,count+1);
const c=n.physicsConstraintRegistry;
c.defineConstraint({operationId:"joint",constraint:{id:"joint",type:"fixed",bodyA:"wall",bodyB:"b"}});
assert.throws(()=>engine.world.atomic(()=>{
  c.removeConstraint({operationId:"detach",constraintId:"joint"});
  r.removeBody({operationId:"remove",bodyId:"b"});
  throw Error("abort detach");
}),/abort detach/);
assert.throws(()=>r.removeBody({operationId:"remove",bodyId:"b"}),/referenced/);
c.removeConstraint({operationId:"detach",constraintId:"joint"});
r.removeBody({operationId:"remove",bodyId:"b"});
