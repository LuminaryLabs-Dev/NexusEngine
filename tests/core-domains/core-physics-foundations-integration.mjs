import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createEngine } from "nexusengine";
import * as p from "nexusengine/domains/physics";
import { createCompositionDomain, createCompositionMcpProvider } from "nexusengine/domains/composition";
import { createMcpDomain } from "nexusengine/domains/mcp";

function make() {
  return createEngine({kits:["Contracts","World","Body","Shape","Material","Collider",
    "Detection","Queries","Contact","Constraints","Surfaces","Solver"]
    .flatMap(key=>p["createPhysics"+key+"Domain"]())});
}
const {n:control}=createEngine({kits:[...createCompositionDomain(),...createMcpDomain()]});
const deny=()=>assert.fail("Write during MCP discovery");
control.mcp.registerProvider(createCompositionMcpProvider({composition:control.composition,
  host:{captureSnapshot:deny,restoreSnapshot:deny,preflight:deny,apply:deny}}));
const discover=async(tool,args)=>(await control.mcp.callTool(tool,args)).structuredContent;
const host=make();
for(const [group,entries,count] of [
  ["contact",p.PHYSICS_CONTACT_KIT_MANIFESTS,12],
  ["constraints",p.PHYSICS_CONSTRAINT_KIT_MANIFESTS,12],
  ["surfaces",p.PHYSICS_SURFACES_KIT_MANIFESTS,9]
]) {
  assert.equal(entries.length,count);
  const {kits}=await discover("kits_list",{domainId:"physics-"+group+"-domain"});
  assert.deepEqual(kits.map(k=>k.id).sort(),entries.map(k=>k.id).sort());
  for(const {id,apiName,source,requires,provides,domainPath} of entries) {
    assert.equal(domainPath,"n:physics:"+group);
    assert.ok(provides.length);
    const {explanation}=await discover("kit_explain",{id});
    for(const token of requires) assert.ok(explanation.dependencies.some(d=>d.token===token),token);
    const factory=(await import("nexusengine"+source.publicSubpath.slice(1)))[source.exportName];
    assert.equal(factory,p[source.exportName]);
    if (!factory().metadata.execution.serializableState) {
      assert.deepEqual(requires,[]);
      const api=createEngine({kits:[factory()]}).n[apiName];
      assert.ok(Object.isFrozen(api) && !api.getSnapshot);
      const installed=host.n[apiName];
      host.installKit(factory());
      assert.equal(host.n[apiName],installed);
      assert.deepEqual(api.getContract(),host.n[apiName].getContract());
      continue;
    }
    assert.throws(()=>createEngine({kits:[factory()]}),/missing token/i);
    const api=host.n[apiName], snapshot=api.getSnapshot();
    host.installKit(factory());
    assert.equal(host.n[apiName],api);
    assert.throws(()=>api.loadSnapshot({...snapshot,id:"invalid"}));
    assert.deepEqual(api.getSnapshot(),snapshot);
    api.reset();
    api.loadSnapshot(snapshot);
    assert.deepEqual(api.getSnapshot(),snapshot);
    console.log("Verified public factory, dependency, lifecycle and MCP discovery",id);
  }
}

const step=1/120;
const close=(a,b)=>assert.ok(Math.abs(a-b)<=1e-10, a+" != "+b);
const digest=v=>createHash("sha256").update(JSON.stringify(v,(_,x)=>{
  if(typeof x==="number") assert.ok(Number.isFinite(x));
  return x;
})).digest("hex");

// Prescribed travel isolates seam and sensor behavior from solver integration.
function run(reverse) {
  const {n}=make(), bodies=n.physicsBodyRegistry, joints=n.physicsConstraintRegistry;
  for(const id of reverse?["b","a"]:["a","b"])
    bodies.defineBody({operationId:"add-"+id,body:{identity:{id},type:{kind:"dynamic"}}});
  joints.defineConstraint({operationId:"attach",constraint:{
    type:"hinge",id:"link",bodyA:"a",bodyB:"b",breakPolicy:{enabled:true,force:5}
  }});
  const tiles=[0,3].map(offset=>n.physicsHeightfieldCollision.prepare({
    id:"tile"+offset,columns:4,rows:2,cellSize:[0.1,1],
    samples:[0,1,2,3,0,1,2,3].map(v=>(v+offset)/10)
  }));
  const pair={proxyAId:"a",proxyBId:"zone",colliderAId:"moving",colliderBId:"trigger"};
  let previous=[], speed=1;
  function advance(tick) {
    const x=tick/1000, local=tick<=300?0:1;
    const floor=tiles[local](tick===300?3*0.1:x-local*0.3,0.5);
    close(floor.height,x);
    const level = tick < 200 ? -1 : 0.5;
    const wet=n.physicsWaterContact.evaluate({depth:2},level,floor.height,floor.height+0.25);
    close(wet.fraction,Math.min(1,Math.max(0,(level-x)*4)));
    speed=n.physicsDragResponse.evaluate([speed,0,0],{drag:1,current:{x:0,y:0}},wet.fraction,step)[0];
    const hit=p.detectNarrowPhase({
      shapeA:{type:"sphere",id:"ball",radius:0.05},shapeB:{type:"sphere",id:"sensor",radius:0.0505},
      poseA:{position:[x,0,0]},poseB:{position:[0.3,0,0]}
    });
    const frame=[n.physicsContactManifold.build(pair,[hit],true)].filter(Boolean);
    const events=n.physicsContactPersistence.diff(previous,frame);
    previous=frame;
    const phase=tick===200?"enter":tick===401?"exit":tick>200&&tick<=400?"stay":null;
    assert.deepEqual(events.map(e=>[e.sensor,e.phase]),phase?[[true,phase]]:[]);
    let response=null;
    if(tick<=360) {
      const endpoint=(id,y)=>({id,position:[x,floor.height,0],velocity:[speed,y,0],inverseMass:1,inverseInertia:1});
      response=n.physicsConstraintSolver.solveJoint(joints.getRecord("link"),{
        bodyA:endpoint("a",0),bodyB:endpoint("b",tick===360?1:0),step,tickId:tick
      });
      assert.equal(response.evaluation.shouldBreak,tick===360);
      if(tick===360) {
        const command={constraintId:"link",expectedRevision:1,operationId:"impact",measurement:response.evaluation.measurement};
        const receipt=joints.breakConstraint(command);
        assert.deepEqual(joints.breakConstraint(command),receipt);
        const before=joints.getSnapshot();
        assert.throws(()=>joints.removeConstraint({operationId:"stale",constraintId:"link",expectedRevision:1}));
        assert.deepEqual(joints.getSnapshot(),before);
        joints.removeConstraint({operationId:"detach",constraintId:"link",expectedRevision:2});
        joints.assertBodyDetachable("b");
        bodies.removeBody({operationId:"remove",bodyId:"b"});
      }
    }
    assert.ok(joints.validateReferences().valid);
    return digest([tick,floor,wet,speed,events,response,joints.getRecord("link"),Boolean(bodies.getRecord("b"))]);
  }
  const sequence=(start)=>Array.from({length:300},(_,i)=>advance(start+i));
  const first=sequence(1);
  const snapshot=JSON.parse(JSON.stringify([bodies.getSnapshot(),joints.getSnapshot(),previous,speed]));
  const second=sequence(301);
  bodies.loadSnapshot(snapshot[0]);
  joints.loadSnapshot(snapshot[1]);
  previous=snapshot[2];
  speed=snapshot[3];
  assert.deepEqual(sequence(301),second);
  return digest([...first,...second]);
}
const hash=run(false);
assert.equal(run(true),hash);
console.log("600 ticks at 120 Hz, checkpoint 300, reversed registration",hash);
