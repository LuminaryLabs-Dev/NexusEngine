// Run normally for regression, or with --benchmark on an idle host for
// five contiguous blocks of 1,200 measured public Engine ticks per scene.
import assert from "node:assert/strict";
import { createEngine } from "nexusengine";
import * as p from "nexusengine/domains/physics";
import { cpus } from "node:os";

const step = 1/120, seed = 33421;
const benchmark = process.argv.includes("--benchmark");
const percentile = (times,q) => [...times].sort((a,b)=>a-b)[Math.ceil(q*times.length)-1];

function scene(count,mixed) {
  const engine = createEngine({tick:{atomic:true,sequenceFrameMetadata:"clock"},
    kits:["Contracts","Lifecycle","World","Body","Shape","Material","Collider",
      "Detection","Queries","Contact","Constraints","Surfaces","Solver"].flatMap(key =>
        p["createPhysics"+key+"Domain"](key==="Body" ? {registry:{eventState:"receipt"}} : {}))});
  const {n} = engine, registry = n.physicsBodyRegistry, providerId = "core-solver";
  n.physicsInstallation.install({operationId:"install",providerId});
  n.physicsStartup.begin({operationId:"start"});
  n.physicsStartup.complete({operationId:"ready",providerReceipt:{providerId,ready:true}});
  const initial = registry.getSnapshot(), joints = [];
  let state = seed;
  const random = () => (state = (Math.imul(state,1664525)+1013904223)>>>0)/2**32;
  for (let i=0;i<count;i+=mixed ? 2 : 1) {
    const x = i+random(), lower = "a"+i, upper = "b"+i;
    for (const id of mixed ? [lower,upper] : [lower]) {
      initial.bodies[id] = {revision:1,body:{identity:{id},type:{kind:"dynamic"},
        pose:{position:[x,id===lower ? .5 : 1.5,0]},
        velocity:{linear:[.25,-(.5+random())*9.81*step,0]}}};
    }
    if (mixed) joints.push({id:"j"+i,bodyA:lower,bodyB:upper,type:"fixed",
      frames:{bodyA:{position:[0,.5,0]},bodyB:{position:[0,-.5,0]}}});
  }
  initial.order = Object.keys(initial.bodies).sort();
  initial.bodyRevision = 1;
  registry.loadSnapshot(initial);
  const solve = n.physicsFixedStepSolver.prepareCoupled(joints);
  const floor = {id:"floor",position:[0,0,0],velocity:[0,0,0],inverseMass:0};
  let pending, fail = false;
  engine.registerTickCheckpoint({id:"frame",capture:()=>pending,restore:x=>{pending=x;}});
  engine.scheduler.addSystem("simulate",()=>{
    const stepId = engine.clock.frame-1;
    const bodies = registry.listMotion(), contacts = [];
    for (const b of bodies) {
      b.inverseInertia = b.inversePrincipal[0];
      b.velocity[1] -= 9.81*step;
      if (b.position[1]<=.5+1e-10) contacts.push({id:"support-"+b.id,a:"floor",b:b.id,
        normal:[0,1,0],point:[b.position[0],0,0]});
    }
    const out = solve({bodies:[...bodies,floor],contacts,step,tickId:stepId});
    if (!out.ok || out.ticks!==1 || out.dropped) throw new Error("Failed solver tick");
    const updates = bodies.map(({id,revision},i)=>{
      const b = out.bodies[i];
      if (b.id!==id) throw new Error("Unexpected body order");
      return {bodyId:id,expectedRevision:revision,pose:{position:b.position,rotation:b.rotation},
        velocity:{linear:b.velocity,angular:b.angularVelocity},sleeping:false,idleSeconds:0,consumeImpulses:true};
    });
    const receipt = registry.commitStep({stepId,updates});
    const report = out.steps[0];
    const frame = n.physicsStep.commitFrame({operationId:"frame:"+stepId,stepId,providerId,
      frame:{bodyRevision:receipt.bodyRevision,contactCount:report.contacts.length,jointCount:report.joints.length}});
    pending = {frame,report,receipt};
  });
  engine.scheduler.addSystem("simulate",()=>{ if (fail) throw new Error("late fault"); });
  function validate() {
    const {frame,report,receipt} = pending;
    assert.equal(frame.stepId,engine.clock.frame-1);
    assert.equal(report.tickId,frame.stepId);
    assert.equal(receipt.changedBodyIds.length,count);
    assert.equal(report.joints.length,joints.length);
    assert.equal(report.contacts.length,mixed ? count/2 : count);
    assert.equal(new Set(report.contacts.map(c=>c.id)).size,report.contacts.length);
    assert.equal(report.islands.length,report.contacts.length);
    for (const c of report.contacts) assert.ok(c.normalImpulse>0 && Number.isFinite(c.normalImpulse));
    for (const g of report.islands) assert.ok(g.converged && g.residual<=1e-10);
  }
  if (!benchmark) {
    const snapshot = () => [engine.getTickSnapshot(),registry.getSnapshot(),n.physicsStep.getSnapshot(),
      pending,engine.world.pendingMutations()];
    const before = snapshot();
    fail = true;
    assert.throws(()=>engine.tick(step),/late fault/);
    assert.deepEqual(snapshot(),before);
    fail = false;
  }
  const samples = [], blocks = [];
  for (let block=-1;block<(benchmark ? 5 : 1);block++) {
    const times = [];
    for (let tick=0;tick<(benchmark ? block<0 ? 300 : 1200 : 4);tick++) {
      const start = performance.now();
      engine.tick(step);
      times.push(performance.now()-start);
      validate();
    }
    if (block<0) continue;
    samples.push(...times);
    blocks.push(percentile(times,.95));
  }
  for (const b of registry.listMotion()) {
    const start = initial.bodies[b.id].body.pose.position;
    assert.ok(Math.abs(b.position[0]-start[0]-.25*step*engine.clock.frame)<1e-8);
    assert.ok(Math.abs(b.position[1]-start[1])<1e-10);
  }
  const result = {count,mixed,seed,step,ticks:samples.length,p50:percentile(samples,.5),
    p95:percentile(samples,.95),p99:percentile(samples,.99),blockP95:blocks};
  console.log(JSON.stringify(result));
  return result;
}

if (benchmark) console.log(JSON.stringify({cpu:cpus()[0].model,node:process.version,platform:process.platform,flags:process.execArgv}));
const results = [32,128,512].flatMap(count=>[scene(count,false),scene(count,true)]);
if (benchmark) assert.ok(results.every(r=>r.p95<=8.33),"Core tick p95 exceeded 8.33 ms");

// ECS-only ticks can roll back without a provider or closure participant.
function checkStream() {
  const engine = createEngine({tick:{atomic:true},kits:[...p.createPhysicsContractsDomain(),
    ...p.createPhysicsBodyDomain({registry:{eventState:"receipt"}})]});
  const registry = engine.n.physicsBodyRegistry;
  registry.defineBody({operationId:"create",body:{identity:{id:"moving"},type:{kind:"dynamic"},
    sleep:{allowSleep:false},force:{linearImpulse:[1,0,0]}}});
  const command = {stepId:0,updates:[{bodyId:"moving",expectedRevision:1,
    pose:{position:[1,2,3],rotation:[0,0,0,-2]},velocity:{linear:[1,0,0],angular:[0,1,0]},
    consumeImpulses:true,sleeping:false,idleSeconds:0}]};
  const before = () => [engine.getTickSnapshot(),registry.getSnapshot(),engine.world.pendingMutations()];
  const initial = before();
  for (const invalid of [{sleeping:true},{idleSeconds:-1},{unknown:true},{expectedRevision:0},
    {pose:{...command.updates[0].pose,rotation:[0,0,0,0]}},
    {velocity:{linear:[NaN,0,0],angular:[0,0,0]}}]) {
    assert.throws(()=>registry.commitStep({stepId:0,updates:[{...command.updates[0],...invalid}]}));
    assert.deepEqual(before(),initial);
  }
  let fail = true;
  engine.scheduler.addSystem("simulate",()=>{
    const receipt = registry.commitStep(command);
    const payload = engine.world.peekJournal().filter(e=>e.kind==="event").at(-1).payload;
    assert.deepEqual(payload.receipt,receipt);
    assert.equal(payload.state,undefined);
    payload.receipt.changedBodyIds.length = 0;
    receipt.changedBodyIds.length = 0;
    if (fail) throw new Error("cancel");
  });
  assert.throws(()=>engine.tick(step),/cancel/);
  assert.deepEqual(before(),initial);
  fail = false;
  engine.tick(step);
  const saved = registry.getSnapshot(), clean = structuredClone(command);
  command.updates[0].pose.position[0] = 50;
  const motion = registry.listMotion()[0];
  assert.deepEqual(motion.rotation,[0,0,0,1]);
  motion.position[0] = motion.inversePrincipal[0] = 99;
  assert.deepEqual(registry.getSnapshot(),saved);
  assert.deepEqual(registry.commitStep(clean).changedBodyIds,["moving"]);
  assert.throws(()=>registry.commitStep(command),/Conflicting/);
  assert.deepEqual(registry.getBody("moving").force.linearImpulse,[0,0,0]);
  registry.loadSnapshot(saved);
  assert.deepEqual(registry.getSnapshot(),saved);
}
checkStream();
