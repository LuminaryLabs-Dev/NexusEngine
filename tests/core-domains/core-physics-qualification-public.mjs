import assert from "node:assert/strict";
import {host,boot,p} from "./core-physics-qualification-host.mjs";
import {workerFactory} from "./core-physics-execution-transport.mjs";

const engine=host(),n=boot(engine),r=n.physicsBodyRegistry,c=n.physicsConstraintRegistry;
n.physicsMaterial.defineMaterial({operationId:"land",material:{id:"land"}});
const terrain=n.physicsTerrainColliderSync;
function cell(x,generation) {
  const source=n.terrain.prepareCell({operationId:"cell"+x+"-"+generation,x,z:0}).result;
  return terrain.activateTerrain(engine,terrain.terrainPlan(source,generation),generation,"land");
}
let left=cell(-1,1),right=cell(0,1);
let sample=terrain.prepareTerrain([left,right]);
function define(id,position,kind="dynamic",operationId=id) {
  r.defineBody({operationId,body:{identity:{id},type:{kind},pose:{position}}});
}
define("ball",[8,3.5,21]); define("load",[12,3.5,22]);
define("gate",[9,3.5,21],"static");
define("root",[12,6,21],"static"); define("arm",[12,6,21]);
define("pin",[12,8,21],"static"); define("weight",[12,8,21]);
const joint={id:"hinge",bodyA:"root",bodyB:"arm",type:"hinge"};
c.defineConstraint({operationId:"hinge",constraint:joint});
c.defineConstraint({operationId:"stop",constraint:{id:"stop",bodyA:"root",bodyB:"arm",type:"limit",
  parameters:{mode:"angular",minimum:-.5,maximum:.5}}});
for (const axis of [[0,0,0],[0,1,0]]) assert.throws(()=>n.physicsArticulationRegistry.registerRig(n,[],{
  id:"invalid",bodies:[{id:"root"},{id:"arm"}],joints:[{id:"hinge",parentBodyId:"root",childBodyId:"arm",type:"hinge",axis}]
}),/axis/);
const rigs=n.physicsArticulationRegistry.registerRig(n,[],{id:"rig",bodies:[{id:"root"},{id:"arm"}],
  joints:[{id:"hinge",parentBodyId:"root",childBodyId:"arm",type:"hinge",axis:[1,0,0]}]});
const [compiled]=n.physicsArticulatedBody.compileArticulation(n,rigs,"rig",1);
assert.deepEqual(compiled.ids,["arm"]);
assert.deepEqual(compiled.bodies.map(b=>b.id),["arm","root"]);
assert.deepEqual(compiled.joints.map(j=>j.constraint.id),["hinge","stop"]);
assert.throws(()=>n.physicsArticulatedBody.compileArticulation(n,rigs,"rig",0),/stale/);
const [joined]=n.physicsArticulatedBody.compileArticulation(n,rigs,"rig",1,
  [{id:"external",a:"arm",b:"load",normal:[0,1,0]}]);
assert.deepEqual(joined.ids,["arm","load"]);
n.object.register({id:"marble",collision:"orb",parts:[{id:"tip",collision:"orb",transform:{position:[0,.5,0]}}]});
n.actor.register({id:"pilot",embodimentId:"marble"});
const link={actorId:"pilot",bodyId:"ball",objectId:"marble",generation:1,epoch:0};
const attachment=n.physicsObjectShapeSync.attachObject(engine,{objectId:"marble",bodyId:"ball",materialId:"land",
  generation:r.generation("ball"),records:{orb:{shape:{id:"sphere",type:"sphere",radius:.5}}}});
assert.equal(attachment.colliders.length,2);
let workers;
const pool={
  dispatch:(...args)=>workers.dispatch(...args),
  trace:()=>workers.trace()
};
const profiler=n.physicsPerformance.createProfiler(16);
const pipeline=n.physicsParallelDispatch.createPhysicsPipeline(engine,{worldId:"scene",links:[link],rigs,
  attachments:[attachment],pool,profiler,contacts(bodies){
    const rows=[];
    for (const b of bodies) {
      if (b.id!=="ball" && b.id!=="load") continue;
      const [x,y,z]=b.position,hit=sample([x,y-.5,z],1e-7);
      assert(hit,"lost support "+b.id);
      rows.push({id:"support:"+b.id,a:hit.bodyId,b:b.id,point:hit.point,normal:hit.normal});
      if (b.id==="ball" && Math.abs(x-9)<.25) rows.push({id:"detector",a:"gate",b:b.id,normal:[1,0,0],sensor:true});
    }
    return rows;
  }});
const input=sequence=>({...link,id:"pilot-"+sequence,sequence,velocity:[1,0,0]});
const ticks=[],seen=new Set();
let exits=0,enters=0,breaks=0;
async function play(i,replay) {
  if (i===260) {
    terrain.releaseTerrain(engine,left);
    n.terrain.releaseCell({operationId:"out",cellId:left.id});
    left=cell(-1,2);
    sample=terrain.prepareTerrain([right,left]);
    pipeline.rebind();
  }
  if (i===320) c.defineConstraint({operationId:"breakable",constraint:{id:"fuse",type:"fixed",bodyA:"pin",bodyB:"weight",
    breakPolicy:{enabled:true,force:1}}});
  if (i===460) {
    assert.throws(()=>r.removeBody({operationId:"unsafe",bodyId:"weight"}),/referenced/);
    c.removeConstraint({operationId:"detach",constraintId:"fuse"});
    const stale=r.generation("weight");
    r.removeBody({operationId:"drop",bodyId:"weight"});
    define("weight",[12,8,21],"dynamic","recreate");
    assert.notEqual(stale,r.generation("weight"));
  }
  const commands=i===0?[input(7),input(2)]:i===310?[input(9),input(8)]:[];
  const actuators=i<450?[{id:"drive",jointId:"hinge",articulationId:"rig",generation:1,mode:"position",
    targetPosition:i<300?.25:-.5,stiffness:30,damping:10,maximumForce:10}]:[];
  const request={stepId:i,commands:replay?commands.reverse():commands,actuators};
  const out=replay?await pipeline.stepAsync(request):pipeline.step(request);
  assert.equal(out.receipt.stepId,i);
  if (i<450) {
    const reaction=out.solver.reactions.find(row=>row.id==="drive");
    const motion=new Map(r.listMotion().map(b=>[b.id,b]));
    const jointSample=n.physicsJointState.jointState(joint,motion.get("root"),motion.get("arm"),reaction);
    assert(Number.isFinite(jointSample.effort) && Math.abs(jointSample.effort)<=10+1e-9);
    assert(Math.abs(Math.abs(jointSample.effort)-reaction.torque)<1e-8);
    if (i===0) assert(jointSample.effort>0);
    if (i===295 || i===449) assert(Math.abs(jointSample.position-actuators[0].targetPosition)<.025,
      JSON.stringify({i,jointSample}));
  }
  assert(Math.abs(r.getBody("ball").pose.position[0]-(8+(i+1)/120))<1e-8);
  assert(Math.abs(r.getBody("ball").pose.position[1]-3.5)<1e-9);
  const state=pipeline.read();
  const report=n.physicsContactReport.contactReport(state.manifolds,out.events);
  assert.equal(report.solid,2);
  for (const event of out.events) if (!replay) {
    assert(!seen.has(event.id));seen.add(event.id);
    if (event.sensor && event.type==="enter") enters++;
    if (event.sensor && event.type==="exit") exits++;
    if (event.type==="break") breaks++;
  }
  const digest=n.physicsStateHash.stateHash({output:out,manifolds:state.manifolds,bodies:r.listMotion(),
    cursors:state.cursors,constraints:c.listRecords()});
  if (replay) assert.equal(digest,ticks[i],"divergence at "+i);
  else ticks.push(digest);
}
try {
  for(let i=0;i<300;i++) await play(i,false);
  const checkpoint=pipeline.checkpoint();
  for(let i=300;i<600;i++) await play(i,false);
  assert.deepEqual([enters,exits,breaks],[1,1,1]);
  for (const count of [1,2,4]) {
    pipeline.restore(checkpoint);
    workers=p.createPhysicsPool({count,workerFactory:workerFactory()});
    try {
      for(let i=300;i<600;i++) await play(i,true);
      assert.equal(new Set(workers.trace().map(t=>t.workerId)).size,count);
    } finally {workers.dispose(); workers=null;}
  }
  assert.equal(profiler.read().samples.length,16);
  assert.equal(n.physicsStepReport.stepReport(pipeline.latest()).status,"committed");
  console.log(JSON.stringify({ticks:ticks.length,replayed:300,workers:[1,2,4],breaks,enters,exits,events:seen.size,digest:ticks.at(-1)}));
} finally {workers?.dispose();}
