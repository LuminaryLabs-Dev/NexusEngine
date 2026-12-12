import assert from "node:assert/strict";
import {createEngine} from "nexusengine";
import * as p from "nexusengine/domains/physics";
const kits = ["Contracts","Body","Constraints","Shape","Material","Collider","Detection","Contact","Solver"]
  .flatMap(name => p["createPhysics"+name+"Domain"]());
const {n} = createEngine({kits});
for (const manifest of p.PHYSICS_SOLVER_KIT_MANIFESTS) {
  const entry = await import("nexusengine"+manifest.source.publicSubpath.slice(1));
  assert.equal(entry[manifest.source.exportName]().id,manifest.id);
  assert.equal(typeof n[manifest.apiName].solve,"function");
}
const normal = [0,1,0];
const floor = {inverseMass:0, position:[0,0,0],velocity:[0,0,0]};
const box = {inverseMass:1, position:[0,1,0],velocity:[1,-2,0]};
const row = {a:0,b:1,normal,friction:0.5,restitution:0.5};
const bodies = [floor,box,{...box,position:[0,2,0]}];
const rows = [{...row,restitution:0},{a:1,b:2,normal}];
const pristine = structuredClone(bodies);
assert.deepEqual(n.physicsContactResolution.solve(floor,box,row).b.velocity,[0,1,0]);
assert.equal(n.physicsRestitutionSolver.solve(0.1,1,0.2),0);
assert.equal(n.physicsFrictionSolver.solve(2,1,0.5),0.5);
assert.deepEqual(n.physicsImpulseSolver.solve(box,box,[1,0,0]).a.velocity,[0,-2,0]);
assert.deepEqual(n.physicsStabilization.solve([0,1e-9,0],1e-8),[0,0,0]);
assert.deepEqual(n.physicsConstraintSolver.solve(floor,box,2).b.position,[0,2,0]);
assert.deepEqual(n.physicsPositionalCorrection.solve(floor,box,normal,0.2).b.position,[0,1.2,0]);
assert.deepEqual(n.physicsIslandSolver.solve(bodies,rows),[[1,2]]);
assert.deepEqual(n.physicsIslandSolver.solve(bodies,[row,{...row,b:2}]),[[1],[2]]);
assert.equal(n.physicsSolverConvergence.solve([0,1]).converged,false);
assert.equal(n.physicsSequentialImpulse.solve(bodies,rows,1).converged,false);
assert.equal(n.physicsSequentialImpulse.solve(bodies,rows,32).converged,true);
assert.deepEqual(n.physicsAccumulator.solve({step:0.25,delta:3.125,limit:2}),{ticks:2,remainder:0.125,dropped:2.5});
const run = () => n.physicsFixedStepSolver.solve([floor,box],{step:0.25,delta:0.5},[row]);
assert.deepEqual(run().bodies[1].position,[0,1.5,0]);
assert.deepEqual(run(),run());
assert.deepEqual(bodies, pristine);
assert.throws(()=>n.physicsSolverIteration.solve(1025));
assert.throws(()=>n.physicsAccumulator.solve({delta:-1,step:1}));
assert.throws(()=>n.physicsContactResolution.solve(box,floor,{...row,restitution:2}));
assert.throws(()=>n.physicsSequentialImpulse.solve(bodies,[{...row,b:3}]));
assert.equal(n.physicsAccumulator.solve({delta:0.3,step:0.1}).ticks,3);
const step = 1/120;
let stack = bodies;
for (let i=0; i<12000; i++) {
  stack = stack.map(b => b.inverseMass ? {...b,velocity:[0,b.velocity[1]-9.81*step,0]} : b);
  const result = n.physicsFixedStepSolver.solve(stack,{step,delta:step},rows,32);
  assert.ok(result.convergence.converged);
  stack = result.bodies;
}
assert.ok(Math.abs(stack[2].position[1]-2)<0.001);
console.log("Linear response, bounded stepping, 12000 stack ticks and replay passed.");

const solveRow = n.physicsConstraintSolver.solveRow;
const joint = (type, parameters = {}) => ({id:"joint",bodyA:"a",bodyB:"b",type,parameters});
const state = {position:0, velocityA:0, velocityB:0, inverseA:1, inverseB:1, step:0.25, tickId:4};
for (const mode of ["linear","angular"]) {
  const angular = mode === "angular";
  const drive = {...joint("motor",{mode,targetVelocity:7,[angular?"maxTorque":"maxForce"]:2}),
    breakPolicy:{enabled:true,[angular?"torque":"force"]:2}};
  const response = solveRow(drive,state);
  assert.equal(response.impulse,0.5);
  assert.equal(response.velocityA,-0.5);
  assert.equal(response.velocityB,0.5);
  assert.equal(response.evaluation.shouldBreak,true);
  assert.equal(response.evaluation.measurement.tickId,4);
  assert.deepEqual(solveRow(...JSON.parse(JSON.stringify([drive,state]))),response);
  assert.equal(solveRow(joint("limit",{mode,minimum:-1,maximum:1}),{...state,velocityB:8}).impulse,-2);
  assert.equal(solveRow(joint("drive",{mode,stiffness:100,targetPosition:-5}),state).impulse,-0.25);
  assert.equal(solveRow(joint("spring",{mode,rest:1,stiffness:8}),state).impulse,1);
}
assert.equal(solveRow(joint("distance"),{...state,position:2}).impulse,-2);
assert.throws(()=>solveRow(joint("motor",{axisA:[0,0,0]}),state));
assert.throws(()=>solveRow(joint("motor"),{...state,step:0}));
for (const type of ["hinge","ball-socket","fixed","slider","cone-twist"]) {
  assert.throws(()=>solveRow(joint(type),state),/coupled solver/);
}
const shape = {id:"ball",type:"sphere",radius:0.5};
function trace() {
  let previous = [];
  const events = [];
  const result = n.physicsFixedStepSolver.solve([floor,{...box,position:[0,2,0],velocity:[0,-1,0]}],
    {step:1,delta:4}, (snapshot,tick) => {
      const reverse = tick === 2;
      const [a,b] = reverse ? snapshot.reverse() : snapshot;
      const hit = p.detectNarrowPhase({shapeA:shape,shapeB:shape,poseA:{position:a.position},poseB:{position:b.position}});
      const pair = reverse ? {proxyAId:"b",proxyBId:"a",colliderAId:"b",colliderBId:"a"} :
        {proxyAId:"a",proxyBId:"b",colliderAId:"a",colliderBId:"b"};
      const manifold = n.physicsContactManifold.build(pair,[hit],tick===2);
      const current = manifold ? [manifold] : [];
      events.push(...n.physicsContactPersistence.diff(previous,current));
      previous = current;
      snapshot[0].position[0] = 99;
      return manifold && !manifold.sensor ? [{a:0,b:1,normal:manifold.points[0].normal}] : [];
    });
  assert.deepEqual(result.bodies[1].position,[0,1,0]);
  assert.deepEqual(result.bodies[0].position,[0,0,0]);
  return events;
}
const transitions = trace();
assert.deepEqual(trace(),transitions);
assert.deepEqual(transitions.map(e=>[e.phase,e.sensor]),[["enter",false],["exit",false],["enter",true],["exit",true],["enter",false]]);
for (const {manifold} of transitions) assert.deepEqual(manifold.points,[{normal,depth:0,point:[0,0.5,0]}]);

const spinning = {...box,velocity:[0,-2,0],angularVelocity:[0,0,0],inverseInertia:1};
const eccentric = {a:0,b:1,normal,point:[1,1,0]};
const strike = n.physicsSequentialImpulse.solve([floor,spinning],[eccentric]);
assert.equal(strike.converged,true);
assert.deepEqual(strike.bodies[1].velocity,[0,-1,0]);
assert.deepEqual(strike.bodies[1].angularVelocity,[0,0,1]);
assert.equal(strike.residual,0);
assert.deepEqual(spinning.angularVelocity,[0,0,0]);
const spin = ()=>n.physicsFixedStepSolver.solve([{...spinning,angularVelocity:[0,Math.PI,0]}],{step:1/120,delta:0.5,limit:60});
const rotation = spin().bodies[0].rotation;
assert.ok(Math.abs(rotation[1]-Math.SQRT1_2)<1e-12);
assert.ok(Math.abs(rotation[3]-Math.SQRT1_2)<1e-12);
assert.deepEqual(spin().bodies[0].rotation,rotation);
assert.throws(()=>n.physicsContactResolution.solve(floor,spinning,{...eccentric,point:[0,NaN,1]}));
assert.throws(()=>n.physicsContactResolution.solve(floor,{...spinning,inverseInertia:-1},eccentric));
const fast = {...box,position:[-10,0,0],velocity:[1000,0,0]};
const options = {shapeA:shape,shapeB:shape,step:0.02,restitution:1};
const advance = n.physicsFixedStepSolver.advanceSpherePair;
const impact = advance(fast,floor,options);
assert.ok(Math.abs(impact.timeOfImpact-0.009)<1e-12);
assert.ok(Math.abs(impact.a.position[0]+12)<1e-10);
assert.equal(impact.a.velocity[0],-1000);
assert.deepEqual(advance(fast,floor,options),impact);
assert.equal(advance(fast,floor,{...options,step:0.001}).timeOfImpact,null);
assert.throws(()=>advance(fast,floor,{...options,shapeA:{type:"box",id:"invalid"}}));
