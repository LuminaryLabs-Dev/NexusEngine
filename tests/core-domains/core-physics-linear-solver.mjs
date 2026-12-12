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
