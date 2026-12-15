import assert from "node:assert/strict";
import { createEngine } from "nexusengine";
import * as p from "nexusengine/domains/physics";
import { createCompositionDomain, createCompositionMcpProvider } from "nexusengine/domains/composition";
import { createMcpDomain } from "nexusengine/domains/mcp";

// Keep this file runnable in an isolated consumer with only the packed package.
function make() {
  return createEngine({kits:["Contracts","Body","Constraints","Shape","Material",
    "Collider","Detection","Contact","Solver"].flatMap(key=>p["createPhysics"+key+"Domain"]())});
}
const host = make(), peer = make(), {n} = host;
const {n:control} = createEngine({kits:[...createCompositionDomain(),...createMcpDomain()]});
const deny = ()=>assert.fail("Write during discovery");
control.mcp.registerProvider(createCompositionMcpProvider({composition:control.composition,
  host:{captureSnapshot:deny,restoreSnapshot:deny,preflight:deny,apply:deny}}));
const discover = async(tool,args)=>(await control.mcp.callTool(tool,args)).structuredContent;
const entries = p.PHYSICS_SOLVER_KIT_MANIFESTS;
const {kits} = await discover("kits_list",{domainId:"physics-solver-domain"});
assert.equal(entries.length,13);
assert.deepEqual(kits.map(k=>k.id).sort(),entries.map(k=>k.id).sort());

const zero = [0,0,0], x = [1,0,0], up = [0,1,0], step = 1/120;
const body = (id,velocity=zero,inverseMass=1)=>({id,position:zero,velocity,inverseMass,
  inverseInertia:inverseMass,angularVelocity:zero,rotation:[0,0,0,1]});
const floor = body("floor",zero,0), a = body("a"), b = body("b");
const row = {a:0,b:1,normal:up};
function close(actual,expected,epsilon=1e-10) {
  assert.ok(Number.isFinite(actual) && Math.abs(actual-expected)<=epsilon,
    actual+" differs from "+expected+" by more than "+epsilon);
}
function vector(actual,expected,epsilon) {
  assert.equal(actual.length,expected.length);
  expected.forEach((v,i)=>close(actual[i],v,epsilon));
}

// [valid arguments, invalid arguments, independent expectation]
const direct = {
  physicsFixedStepSolver: [[[body("a",x)],{delta:step,step}],[[a],{step:0,delta:step}],r=>{
    assert.equal(r.ticks,1); vector(r.bodies[0].position,[step,0,0]);
  }],
  physicsAccumulator: [[{delta:.035,step:.01,limit:2}],[{delta:-1,step}],r=>{
    assert.equal(r.ticks,2); close(r.remainder,.005,1e-12); close(r.dropped,.01,1e-12);
  }],
  physicsSolverIteration: [[1],[0],r=>assert.equal(r,1)],
  physicsIslandSolver: [[[floor,a,b],[row,{...row,b:2}]],[[a],[row]],r=>assert.deepEqual(r,[[1],[2]])],
  physicsConstraintSolver: [[a,b,2],[a,b,-1],r=>{
    vector(r.a.position,[-1,0,0]); vector(r.b.position,x);
  }],
  physicsImpulseSolver: [[a,body("b",zero,.5),[2,0,0]],[a,b,[Infinity,0,0]],r=>{
    vector(r.a.velocity,[-2,0,0]); vector(r.b.velocity,x); close(r.a.velocity[0]+2*r.b.velocity[0],0);
  }],
  physicsSequentialImpulse: [[[floor,body("a",[0,-1,0])],[row]],[[a,b],[{...row,b:0}]],r=>{
    assert.equal(r.converged,true); vector(r.bodies[1].velocity,zero);
  }],
  physicsContactResolution: [[floor,body("a",[0,-1,0]),row],[a,b,{normal:zero}],r=>{
    close(r.impulse,1); vector(r.b.velocity,zero);
  }],
  physicsPositionalCorrection: [[a,body("b",zero,3),x,.05,.01],[a,b,x,-1],r=>{
    vector(r.a.position,[-.01,0,0]); vector(r.b.position,[.03,0,0]);
  }],
  physicsFrictionSolver: [[2,1,.5],[2,-1,.5],r=>close(r,.5)],
  physicsRestitutionSolver: [[1,.5,1],[2,1.5,1],r=>close(r,0)],
  physicsStabilization: [[[.125,0,0],.125],[[NaN,0,0],.125],r=>vector(r,zero)],
  physicsSolverConvergence: [[[0,1]],[[NaN]],r=>assert.deepEqual(r,{residual:1,converged:false})]
};
for (const {id,apiName,source,requires,provides,domainPath} of entries) {
  assert.equal(domainPath,"n:physics:solver");
  assert.ok(provides.length);
  const {explanation} = await discover("kit_explain",{id});
  for (const token of requires) assert.ok(explanation.dependencies.some(d=>d.token===token),token);
  const factory = (await import("nexusengine"+source.publicSubpath.slice(1)))[source.exportName];
  assert.equal(factory,p[source.exportName]);
  const empty = createEngine({kits:[]});
  assert.throws(()=>empty.installKit(factory()),/missing token/i);
  assert.equal(empty.n[apiName],undefined);
  const api = n[apiName], other = peer.n[apiName], snapshot = api.getSnapshot();
  assert.notEqual(api,other);
  assert.equal(api.getContract().id,id);
  for (let i=0;i<2;i++) {
    host.installKit(factory());
    assert.equal(n[apiName],api);
  }
  const [args,bad,check] = direct[apiName], pristine = structuredClone(args);
  const result = api.solve(...args);
  check(result);
  assert.throws(()=>api.solve(...bad));
  assert.deepEqual(args,pristine);
  assert.throws(()=>api.loadSnapshot({...snapshot,id:"foreign"}));
  assert.deepEqual(api.getSnapshot(),snapshot);
  api.reset();
  other.loadSnapshot(snapshot);
  assert.deepEqual(other.solve(...pristine),result);
  assert.deepEqual(api.solve(...args),result);
  assert.deepEqual(other.getSnapshot(),snapshot);
  console.log("Public factory, lifecycle, discovery, direct proof and rejection passed",id);
}
assert.equal(n.physicsSolverIteration.solve(1024),1024);
for (const count of [1025,1.5,NaN]) assert.throws(()=>n.physicsSolverIteration.solve(count));
vector(n.physicsPositionalCorrection.solve(floor,a,x,.05,.01).a.position,zero);
vector(n.physicsStabilization.solve([.25,0,0],.125),[.25,0,0]);
close(n.physicsFrictionSolver.solve(2,0,.5),0);
close(n.physicsRestitutionSolver.solve(2,.5,1),1);

const {solveCoupled} = n.physicsFixedStepSolver;
const joint = (type,parameters={},patch={})=>({id:"link",type,bodyA:"a",bodyB:"b",parameters,...patch});
const impact = {id:"floor-a",a:"floor",b:"a",normal:up};
const byId = (r,id)=>r.bodies.find(b=>b.id===id);
function solve(input) {
  const pristine = structuredClone(input);
  const r = solveCoupled({step,...input});
  assert.deepEqual(input,pristine);
  assert.equal(r.ok,true,JSON.stringify(r.steps.at(-1)?.islands));
  assert.equal(r.steps.length,r.ticks);
  assert.deepEqual(r.bodies.map(b=>b.id),input.bodies.map(b=>b.id).sort());
  for (const tick of r.steps) for (const island of tick.islands) {
    assert.equal(island.converged,true);
    assert.ok(island.residual<=(input.tolerance??1e-10));
  }
  return r;
}

// One pass in either order misses one condition. The joint alone gives
// a common falling speed. A contact followed by a joint reopens contact.
const falling = [body("a",[0,-1,0]),body("b",[0,-1,0])];
const lock = (bodyA,bodyB)=>n.physicsConstraintSolver.solveJoint(joint("fixed"),{step,bodyA,bodyB});
const stop = v=>({...n.physicsContactResolution.solve(floor,v,impact).b,id:v.id});
const tied = lock(...falling);
close(stop(tied.bodyA).velocity[1]-tied.bodyB.velocity[1],1);
close(lock(stop(falling[0]),falling[1]).bodyA.velocity[1],-.5);

// Momentum determines the free velocity. The unilateral floor can increase
// the total momentum only when that velocity would point into the floor.
for (const [ma,mb] of [[1,1],[1,10],[10,1],[1,100],[100,1]]) {
  for (const [va,vb] of [[-1,-1],[1,1],[-1,2]]) {
    const bodies = [floor,body("a",[0,va,0],1/ma),body("b",[0,vb,0],1/mb)];
    const input = {bodies,contacts:[impact],joints:[joint("fixed")],iterations:48};
    const initial = ma*va+mb*vb, v = Math.max(0,initial/(ma+mb));
    const epsilon = ma===mb ? 1e-10 : 1e-8;
    const r = solve(input), tick = r.steps[0];
    for (const id of ["a","b"]) vector(byId(r,id).velocity,[0,v,0],epsilon);
    close(tick.contacts[0].normalImpulse,(ma+mb)*v-initial,epsilon);
    vector(tick.joints[0].impulse,[0,mb*(v-vb),0],epsilon);
    assert.ok((ma+mb)*v*v<=ma*va*va+mb*vb*vb+epsilon);
    assert.deepEqual(solve({...input,bodies:bodies.slice().reverse()}),r);
    assert.deepEqual(solve({...input,contacts:[{...impact,a:0,b:1}]}),r);
  }
}
console.log("Mixed pair momentum, signed impulses, separation and mass ratios passed");

// For a locked chain the mass-weighted projection onto v0=...=vn is
// 1 (1^T M 1)^-1 1^T M v. A fixed anchor instead forces v=0.
const masses = [1,7,4,2,8], speeds = [5,-2,0,7,1];
const chain = masses.map((mass,i)=>body("link-"+i,[0,speeds[i],0],1/mass));
const links = chain.slice(1).map(({id},i)=>joint("fixed",{},
  {id:"joint-"+i,bodyA:chain[i].id,bodyB:id}));
const momentum = masses.reduce((sum,mass,i)=>sum+mass*speeds[i],0);
const mean = momentum/masses.reduce((a,b)=>a+b);
const free = solve({bodies:chain,joints:links});
for (const part of free.bodies) vector(part.velocity,[0,mean,0],1e-8);
assert.deepEqual(solve({bodies:chain.slice().reverse(),joints:links.slice().reverse()}),free);
const root = joint("fixed",{},{bodyA:"floor",bodyB:chain[0].id});
const anchored = solve({bodies:[floor,...chain],joints:[root,...links]});
for (const part of anchored.bodies) vector(part.velocity,zero,1e-8);

const fixed = body("a",zero,0);
const moving = {...body("b",[1,2,3]),angularVelocity:[4,5,6]};
for (const [type,linear,angular] of [
  ["fixed",zero,zero], ["hinge",zero,[4,0,0]], ["slider",x,zero],
  ["ball-socket",zero,[4,5,6]], ["cone-twist",zero,[4,5,6]]
]) {
  const active = joint(type), bodies = [fixed,moving];
  const r = solve({bodies,joints:[active]});
  vector(byId(r,"b").velocity,linear);
  vector(byId(r,"b").angularVelocity,angular);
  vector(byId(r,"b").position,linear.map(v=>v*step));
  const reversed = solve({bodies,joints:[{...active,bodyA:"b",bodyB:"a"}]});
  vector(byId(reversed,"b").velocity,linear);
  vector(byId(reversed,"b").angularVelocity,angular);
}
const rotation = [0,0,Math.SQRT1_2,Math.SQRT1_2];
const rotated = joint("slider",{},{frames:{bodyA:{rotation},bodyB:{rotation}}});
vector(byId(solve({bodies:[fixed,moving],joints:[rotated]}),"b").velocity,[0,2,0]);
const cone = joint("cone-twist",{coneAngle:2*step,twistMinimum:-step,twistMaximum:step});
const limited = byId(solve({bodies:[fixed,moving],joints:[cone]}),"b").angularVelocity;
vector([limited[0],Math.hypot(...limited.slice(1))],[1,2]);
const offset = joint("ball-socket",{},{frames:{bodyB:{position:x}}});
const pivot = byId(solve({bodies:[fixed,{...body("b",[1,2,3]),position:[-1,0,0]}],joints:[offset]}),"b");
vector(pivot.velocity,[0,1,1.5]);
vector(pivot.angularVelocity,[0,1.5,-1]);

for (const iterations of [1,8,48]) {
  for (const type of ["motor","drive"]) for (const mode of ["linear","angular"]) {
    const angular = mode==="angular";
    const axisField = angular ? "angularVelocity" : "velocity";
    const impulseField = angular ? "angularImpulse" : "impulse";
    const effort = angular ? "torque" : "force";
    for (const sign of [-1,1]) {
      const parameters = {mode,targetVelocity:sign*100,[angular?"maxTorque":"maxForce"]:12};
      if (type==="drive") Object.assign(parameters,{targetPosition:0,stiffness:1,damping:100});
      const motor = joint(type,parameters,{breakPolicy:{enabled:true,[effort]:12}});
      const input = {bodies:[fixed,{...b,[axisField]:up}],joints:[motor],iterations};
      const r = solve(input), applied = r.steps[0].joints[0];
      vector(byId(r,"b")[axisField],[sign*.1,1,0]);
      vector(applied[impulseField],[sign*.1,0,0]);
      close(applied.evaluation.measurement[effort],12);
      assert.equal(applied.evaluation.shouldBreak,true);
    }
  }
  const stiffness = 1e6, damping = 40;
  const spring = joint("spring",{stiffness,damping,rest:1});
  const r = solve({bodies:[fixed,{...body("b",x),position:[2,0,0]}],joints:[spring],iterations});
  // Backward Euler at the new position 2 + step * v.
  close(byId(r,"b").velocity[0],(1-step*stiffness)/(1+step*damping+step*step*stiffness));
}
const bound = joint("limit",{minimum:-1,maximum:1});
const length = joint("distance",{minimumDistance:0,maximumDistance:1});
for (const active of [length,bound]) for (const sign of [-1,1]) {
  const target = {...body("b",[sign,0,0]),position:x};
  const r = solve({bodies:[fixed,target],joints:[active]});
  close(byId(r,"b").velocity[0],Math.min(sign,0));
}
const coincident = solve({bodies:[a,b],joints:[length]});
vector(byId(coincident,"b").velocity,zero);
console.log("All ten joint types, frame transforms, chains and accumulated effort passed");

// Friction must shrink with the revised normal load. The joint lifts A off
// the floor, so even a nonzero initial closing speed cannot leave any drag.
const glancing = {bodies:[floor,body("a",[3,-1,0]),body("b",[3,2,0])],
  contacts:[{...impact,friction:.5}],joints:[joint("fixed")]};
const lifted = solve(glancing);
for (const id of ["a","b"]) vector(byId(lifted,id).velocity,[3,.5,0]);
vector(lifted.steps[0].contacts[0].tangentImpulse,zero);
const bounce = {bodies:[floor,body("a",[3,-2,4])],
  contacts:[{...impact,restitution:.5,threshold:1,friction:.5}]};
for (const iterations of [1,8,48]) {
  const r = solve({...bounce,iterations}), contact = r.steps[0].contacts[0];
  close(contact.normalImpulse,3);
  vector(contact.tangentImpulse,[-.9,0,-1.2]);
  vector(byId(r,"a").velocity,[2.1,1,2.8]);
}
const witness = solve({bodies:[floor,body("a",[0,-2,0])],contacts:[{...impact,point:x}]});
vector(byId(witness,"a").velocity,[0,-1,0]);
vector(byId(witness,"a").angularVelocity,[0,0,1]);

const bodies = [floor,a,b];
const contacts = [impact,{...impact,id:"floor-b",b:"b"},{id:"probe",a:"a",b:"b",normal:x,sensor:true}];
const linked = solve({bodies,contacts,joints:[joint("fixed")]});
assert.deepEqual(linked.steps[0].islands.map(i=>i.ids),[["a","b"]]);
const disabled = {constraint:joint("fixed"),status:"disabled",revision:1};
const isolated = solve({bodies,contacts,joints:[disabled]});
assert.deepEqual(isolated.steps[0].islands.map(i=>i.ids),[["a"],["b"]]);
assert.deepEqual(solve({bodies:bodies.slice().reverse(),contacts:contacts.slice().reverse(),joints:[disabled]}),isolated);
assert.equal(isolated.steps[0].joints.length,0);
const clamped = solve({bodies:[body("a",x)],delta:.035,step:.01,limit:2,tickId:9});
assert.deepEqual(clamped.steps.map(t=>t.tickId),[9,10]);
close(clamped.remainder,.005,1e-12); close(clamped.dropped,.01,1e-12);
vector(clamped.bodies[0].position,[.02,0,0]);
const idle = solve({bodies:[body("a",x)],delta:step/2});
assert.equal(idle.ticks,0); close(idle.remainder,step/2);
vector(idle.bodies[0].position,zero);

for (const invalid of [
  {bodies:[a,a]}, {bodies:[{...a,id:""}]}, {bodies:[{...a,inverseInertia:[1,2,3]}]},
  {bodies:[{...a,velocity:[0,NaN,0]}]}, {contacts:[{...impact,b:"missing"}]},
  {contacts:[{...impact,normal:zero}]}, {joints:[joint("fixed",{},{bodyB:"missing"})]},
  {joints:[joint("fixed"),joint("hinge")]}, {step:0}, {delta:-1}, {remainder:step},
  {iterations:0}, {iterations:1025}, {tolerance:NaN}
]) {
  const input = {bodies,step,...invalid}, snapshot = structuredClone(input);
  assert.throws(()=>solveCoupled(input),JSON.stringify(invalid));
  assert.deepEqual(input,snapshot);
}

// Two prescribed velocities cannot both be satisfied. A later empty tick
// must never hide the failure or make an earlier partial result committable.
const walls = [body("left",x,0),a,body("right",[-1,0,0],0)];
const squeeze = [{id:"left-a",a:"left",b:"a",normal:x},{id:"a-right",a:"a",b:"right",normal:x}];
for (const failAt of [0,1]) {
  const before = structuredClone(walls), visited = [];
  const result = solveCoupled({bodies:walls,step,delta:3*step,iterations:1,
    contacts:(state,tickId,dt)=>{
      close(dt,step);
      visited.push(tickId);
      return tickId===failAt ? squeeze : [];
    }});
  assert.equal(result.ok,false);
  assert.equal(result.failedStepId,failAt);
  assert.equal(result.ticks,0);
  assert.deepEqual(visited,failAt ? [0,1] : [0]);
  assert.deepEqual(walls,before);
  for (const original of walls) {
    vector(byId(result,original.id).velocity,original.velocity);
    vector(byId(result,original.id).position,original.position);
  }
  const failure = result.steps.at(-1).islands.find(i=>!i.converged);
  assert.equal(failure.iterations,1);
  assert.ok(failure.residual>0);
  const retry = solve({bodies:walls,contacts:[squeeze[0]]});
  vector(byId(retry,"a").velocity,x);
}
console.log("Mixed reprojection, island isolation, strict failure and retry passed");

// Satisfying a floor contact alone is insufficient. A capped motor applied
// after a hard lock reopens exactly 1 m/s (or rad/s) on the first sweep.
for (const mode of ["linear","angular"]) {
  const kind = mode==="linear" ? "translation" : "angular";
  const actuator = joint("motor",{mode,targetVelocity:100,[mode==="linear"?"maxForce":"maxTorque"]:120},
    {id:"actuator"});
  const input = {step,bodies:[floor,fixed,b],contacts:[{...impact,b:"b"}],
    joints:[joint("fixed"),actuator]};
  const failed = solveCoupled({...input,iterations:1});
  assert.equal(failed.ok,false);
  const diagnostics = failed.steps[0].islands[0];
  close(diagnostics.residuals.contact,0);
  close(diagnostics.residuals[kind],1);
  assert.ok(diagnostics.offendingRowIds.includes("link"));
  const settled = solve(input);
  vector(byId(settled,"b").velocity,zero);
  vector(byId(settled,"b").angularVelocity,zero);
  assert.deepEqual(solve({...input,joints:input.joints.slice().reverse()}),settled);
}

// The original two-contact stack now fits one block. The second empty
// refresh must keep the stopped velocities and preserve the first report.
const stack = [floor,...falling.map((part,i)=>({...part,position:[0,i+1,0]}))];
const batch = solveCoupled({bodies:stack,step,delta:2*step,iterations:1,
  contacts:(state,tick)=>{
    const index = id=>state.findIndex(v=>v.id===id);
    if (tick) return [];
    const rows = [impact,{a:"a",b:"b",normal:up}];
    state[index("a")].position[1] = 999; // isolated callback snapshot
    return rows.map(r=>({...r,a:index(r.a),b:index(r.b)}));
  }});
assert.equal(batch.ok,true);
assert.equal(batch.ticks,2);
assert.deepEqual(batch.steps.map(t=>t.contacts.length),[2,0]);
for (const part of stack) {
  vector(byId(batch,part.id).position,part.position);
  vector(byId(batch,part.id).velocity,zero);
}
console.log("Separate angular and translation residuals and two-tick recovery passed");

for (const invalid of [
  {contacts:[{...impact,sensor:"false"}]},
  {delta:0,contacts:[{...impact,b:"missing"}]}, {delta:0,contacts:[{...impact,normal:zero}]},
  {contacts:[impact,impact]}
]) assert.throws(()=>solveCoupled({bodies,step,...invalid}));
const prescribed = {...floor,velocity:x,angularVelocity:up};
const kinematic = solve({bodies:[prescribed]});
vector(kinematic.bodies[0].position,zero);
vector(kinematic.bodies[0].rotation,prescribed.rotation);
vector(kinematic.bodies[0].angularVelocity,up);

for (const threshold of [11,12,13]) {
  const command = joint("motor",{targetVelocity:100,maxForce:12},{breakPolicy:{enabled:true,force:threshold}});
  const r = solve({bodies:[fixed,b],joints:[command],delta:2*step});
  const broken = threshold<=12;
  assert.equal(r.steps[0].joints[0].evaluation.shouldBreak,broken);
  assert.equal(r.steps[1].joints.length,broken ? 0 : 1);
  close(byId(r,"b").velocity[0],broken ? .1 : .2);
}
console.log("Static validation, prescribed orientation and per-tick break thresholds passed");

// Cross the 32-row dense boundary with an analytical momentum reference.
// Each supported chain transfers its entire downward momentum to the floor.
for (const count of [7,12,32,128]) for (const ratio of [1,10,100]) for (const grounded of [false,true]) {
  const bodies = [], joints = [];
  let total = 0, vertical = 0, horizontal = 0;
  for (let i=0;i<count;i++) {
    const mass = i%2 ? 1 : ratio;
    const v = [(i%7)-3,-1-(i%3),0];
    total += mass;
    vertical += mass*v[1];
    horizontal += mass*v[0];
    bodies.push(body("b"+i,v,1/mass));
    if (i) joints.push(joint("fixed",{}, {id:"f"+i,bodyA:"b"+(i-1),bodyB:"b"+i}));
  }
  const contacts = grounded ? [{...impact,b:"b0"}] : [];
  if (grounded) bodies.push(floor);
  const result = solve({bodies,joints,contacts});
  assert.deepEqual(solve({bodies:[...bodies].reverse(),joints:[...joints].reverse(),contacts}),result);
  for (const b of result.bodies) if (b.inverseMass)
    vector(b.velocity,[horizontal/total,grounded ? 0 : vertical/total,0],1e-8);
  if (grounded) close(result.steps[0].contacts[0].normalImpulse,-vertical,1e-7);
}
assert.throws(()=>solveCoupled({step,bodies:[{...a,rotation:[0,,0,1]}]}),/finite/);
const huge = solve({bodies:[{...a,rotation:[1.6e308,1.6e308,0,1]}]});
close(Math.hypot(...huge.bodies[0].rotation),1);
console.log("24 large fixed chains, 100:1 mass ratios, replay and quaternion extremes passed");

// Exercise fill-in at a shared hub and a redundant equality in a chain.
for (const star of [false,true]) {
  const bodies = Array.from({length:32},(_,i)=>body("k"+i,[i,1,-i]));
  const joints = bodies.slice(1).map(({id},i)=>joint("fixed",{},
    {id:"e"+i,bodyA:star?"k0":"k"+i,bodyB:id}));
  if (!star) joints.push({...joints[0],id:"duplicate"});
  const result = solve({bodies,joints});
  for (const b of result.bodies) vector(b.velocity,[15.5,1,-15.5],1e-8);
}

// Opposite endpoint order can leave a tiny nonzero pivot for a redundant row.
{
  const bodies = Array.from({length:12},(_,i)=>({...body("k"+i,
    [Math.sin(3*i),i%3,-.4*i],i%2 ? .1 : 1),angularVelocity:[.01*i,.001*i*i,Math.cos(i)]}));
  const joints = bodies.slice(1).map(({id},i)=>joint("fixed",{},
    {id:"j"+(101+i),bodyA:"k"+i,bodyB:id}));
  for (const [bodyA,bodyB] of [["k6","k7"],["k7","k6"]]) {
    const copy = joint("fixed",{},{id:"zcopy",bodyA,bodyB});
    solve({bodies,joints:[...joints,copy]});
    copy.frames={bodyA:{position:[.1,0,0]}};
    assert.equal(solveCoupled({bodies,joints:[...joints,copy],step}).ticks,0);
  }
}
for (const type of ["motor","drive"]) for (const mode of ["linear","angular"]) {
  const axis = [Math.sin(3),Math.cos(3),0], angular = mode==="angular";
  for (const cap of [4.99,5,5.01]) {
    const parameters = {mode,axisA:axis,axisB:axis,targetVelocity:100,[angular?"maxTorque":"maxForce"]:cap};
    if (type==="drive") Object.assign(parameters,{targetPosition:0,stiffness:1,damping:100});
    const command = joint(type,parameters,{breakPolicy:{enabled:true,force:5,torque:5}});
    const {evaluation} = solve({bodies:[a,b],joints:[command]}).steps[0].joints[0];
    assert.equal(evaluation.measurement[angular?"torque":"force"],cap);
    assert.equal(evaluation.shouldBreak,cap>=5);
  }
}

// One moving body can still couple contacts through rotation alone.
{
  const rotor = {...body("rotor",zero,0),inverseInertia:1};
  const bodies = [body("top",[0,2,0]),rotor,body("bottom")];
  bodies[0].inverseInertia = bodies[2].inverseInertia = 0;
  const contacts = [0,1].map(a=>({a,b:a+1,normal:up,point:x}));
  assert.deepEqual(n.physicsIslandSolver.solve(bodies,contacts),[[0,1,2]]);
  const solved = n.physicsFixedStepSolver.solveCoupled({bodies,contacts,step});
  assert.ok(solved.ok);
  for (const b of solved.bodies) close(b.id==="rotor" ? b.angularVelocity[2] : b.velocity[1],2/3);
}

for (const type of ["motor","drive"]) for (const mode of ["linear","angular"]) {
  const angular = mode==="angular", kind = angular ? "torque" : "force";
  const parameters = {axisA:x,axisB:x,mode,targetVelocity:100,[angular ? "maxTorque" : "maxForce"]:1.9};
  if (type==="drive") Object.assign(parameters,{targetPosition:0,stiffness:1,damping:1000});
  const joint = {type,id:"limited",bodyA:"a",bodyB:"b",parameters,breakPolicy:{enabled:true,[kind]:1.9}};
  const out = n.physicsConstraintSolver.solveRow(joint,{position:0,velocityA:0,velocityB:0,inverseA:1,inverseB:1,step});
  assert.equal(out.evaluation.measurement[kind],1.9);
  assert.ok(out.evaluation.shouldBreak);
}

{
  const solver = n.physicsFixedStepSolver;
  const motor = {type:"motor",id:"m",bodyA:"a",bodyB:"b",parameters:{mode:"linear",targetVelocity:10,maxForce:1}};
  const spec = {step,bodies:[a,b],contacts:[row]};
  const prepared = solver.prepareCoupled([motor]);
  const expected = solver.solveCoupled({...spec,joints:[motor]});
  motor.parameters.targetVelocity = -10;
  const first = prepared(spec);
  assert.deepEqual(first,expected);
  first.steps[0].contacts[0].tangentImpulse[0] = 42;
  first.steps[0].joints[0].angularImpulse[1] = 3;
  first.steps[0].joints[0].evaluation.policy.enabled = true;
  assert.deepEqual(prepared(spec),expected);
  assert.throws(()=>prepared({...spec,joints:[]}));
  const socket = {type:"ball-socket",bodyA:"a",bodyB:"b",id:"socket"};
  const pair = () => n.physicsConstraintSolver.solveJoint(socket,{bodyA:a,bodyB:b,step});
  pair().angularImpulse[0] = 42;
  assert.deepEqual(pair().angularImpulse,zero);
}

// Freeze the audited 960-fixture distribution. Prescribed endpoint
// velocities make the following locked-contact combinations infeasible.
function convergenceGrid() {
  const conflicts = new Set(["fixed65","fixed89","cone-twist5","cone-twist29",
    "cone-twist65","cone-twist77","cone-twist89"]);
  let passed = 0, rejected = 0;
  let seed=693110;
  const rand = ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32);
  const vec=f=>[0,1,2].map(()=>(rand()-.5)*f);
  const quat=()=>[...vec(.7),.95];
  const body=(id,inv)=>({id,position:vec(.1),velocity:vec(4),angularVelocity:vec(4),rotation:quat(),inverseMass:inv,inverseInertia:inv*.5});
  const anchor=()=>({position:vec(.2),rotation:quat()});

  for (let i=0;i<96;i++) for (const type of ['ball-socket','cone-twist','distance','drive','fixed','hinge','limit','motor','slider','spring']){
    const mode=i%2?'angular':'linear';
    const axes={axisA:vec(1),axisB:vec(1)};
    const p={...axes,mode};
    const max={[(mode==='angular'?'maxTorque':'maxForce')]:12};
    const opts={
        fixed:{},'ball-socket':{},hinge:axes,slider:axes,
        distance:{minimumDistance:0,maximumDistance:.09},
        'cone-twist':{...axes,coneAngle:.5,twistMinimum:-.22,twistMaximum:.31},
        motor:{...p,targetVelocity:100*(i%3?-1:1),...max},
        drive:{...p,targetPosition:-.1,targetVelocity:.6,...max,stiffness:1000,damping:5},
        spring:{...p,rest:.25,stiffness:1000,damping:5},
        limit:{...p,minimum:-.2,maximum:.22}
    };
    const bodies=[body('a',i%4===1?0:1),body('b',i%3?1:.01)];
    const j={type,id:'test',bodyA:'a',bodyB:'b',frames:{bodyA:anchor(),bodyB:anchor()},parameters:opts[type],breakPolicy:{enabled:true,force:12,torque:12}};
    const input={bodies,joints:[j],contacts:[],step,tickId:i};
    if (i%3===2) {
       bodies.push(body('c',0));
       input.contacts.push({a:'c',b:'b',id:'touch',normal:[0,1,0],point:vec(.15),friction:.1,restitution:.1});
    }

    const initial = structuredClone(input);
    const r = n.physicsFixedStepSolver.solveCoupled(input);
    assert.deepEqual(input,initial);
    const island = r.steps[0].islands[0];
    assert.ok(island.iterations<=48);
    if (conflicts.has(type+i)) {
      assert.equal(r.ok,false,type+i);
      assert.equal(r.ticks,0);
      assert.equal(r.failedStepId,i);
      assert.ok(island.offendingRowIds.length && island.residual>1e-10);
      const start = n.physicsFixedStepSolver.solveCoupled({...input,delta:0});
      assert.deepEqual(r.bodies,start.bodies);
      rejected++;
    } else {
      assert.ok(r.ok && r.ticks===1 && island.converged && island.residual<=1e-10,type+i);
      passed++;
    }
    assert.deepEqual(n.physicsFixedStepSolver.solveCoupled({...input,bodies:[...bodies].reverse()}),r);
  }
  assert.deepEqual([passed,rejected],[953,7]);
  console.log("Default coupled solve", {passed,rejected});
}
convergenceGrid();

// A rejected collision must leave both the protected Kit and source list intact.
{
  const registry = control.composition.registry;
  const before = registry.getSnapshot();
  for (const {id} of entries) {
    const kit = registry.getKit(id);
    assert.throws(()=>registry.registerKit({...kit,responsibility:"conflict"}),/cannot be replaced/);
  }
  assert.deepEqual(registry.getSnapshot(),before);
}
