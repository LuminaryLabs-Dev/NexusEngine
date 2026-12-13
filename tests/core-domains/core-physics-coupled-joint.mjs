import assert from "node:assert/strict";
import {createEngine} from "nexusengine";
import * as p from "nexusengine/domains/physics";
import {createConstraintsFixture, descriptor} from "../helpers/physics-constraints-fixture.mjs";

const kits = ["Contracts","Body","Constraints","Shape","Material","Collider","Detection","Contact","Solver"]
  .flatMap(name => p["createPhysics"+name+"Domain"]());
const {solveJoint} = createEngine({kits}).n.physicsConstraintSolver;
const zero = [0,0,0];
const bodyA = {id:"a",position:zero,velocity:zero,inverseMass:0,inverseInertia:0};
const bodyB = {id:"b",position:zero,velocity:[1,2,3],angularVelocity:[4,5,6],inverseMass:1,inverseInertia:1};
const state = {step:.1,tickId:7,bodyA,bodyB};
const close = (v,w) => v.forEach((x,i)=>assert.ok(Math.abs(x-w[i])<1e-8, [v,w].join(" vs ")));
for (const [type,linear,angular] of [
  ["fixed",zero,zero], ["slider",[1,0,0],zero], ["hinge",zero,[4,0,0]],
  ["ball-socket",zero,[4,5,6]], ["cone-twist",zero,[4,5,6]]
]) {
  const args = [descriptor(type),state];
  const before = structuredClone(args);
  const result = solveJoint(...args);
  close(result.bodyB.velocity,linear);
  close(result.bodyB.angularVelocity,angular);
  assert.deepEqual(args,before);
  assert.deepEqual(solveJoint(...JSON.parse(JSON.stringify(args))),result);
}
const cone = descriptor("cone-twist","joint",{parameters:{coneAngle:.2,twistMinimum:-.1,twistMaximum:.1}});
const constrained = solveJoint(cone,state).bodyB.angularVelocity;
close([constrained[0],Math.hypot(...constrained.slice(1))],[1,2]);
const spun = {...bodyB,rotation:[Math.sin(.2),0,0,Math.cos(.2)],angularVelocity:zero};
close(solveJoint(cone,{...state,bodyB:spun}).bodyB.angularVelocity,[-3,0,0]);
const aligned = descriptor("hinge","joint",{parameters:{axisA:[0,1,0],axisB:[0,1,0]}});
close(solveJoint(aligned,state).bodyB.angularVelocity,[0,5,0]);
const offset = descriptor("ball-socket","joint",{frames:{bodyB:{position:[1,0,0]}}});
const pivot = solveJoint(offset,{...state,bodyB:{...bodyB,position:[-1,0,0],angularVelocity:zero}}).bodyB;
close(pivot.velocity,[0,1,1.5]);
close(pivot.angularVelocity,[0,1.5,-1]);
const pair = solveJoint(descriptor("fixed"),{...state,bodyA:{...bodyA,inverseMass:1,inverseInertia:1}});
for (const b of [pair.bodyA,pair.bodyB]) {
  close(b.velocity,[.5,1,1.5]);
  close(b.angularVelocity,[2,2.5,3]);
}
// A rotated frame must move the free slider axis into world Y.
const rotation = [0,0,Math.SQRT1_2,Math.SQRT1_2];
const slider = descriptor("slider","joint",{frames:{bodyA:{rotation},bodyB:{rotation}}});
close(solveJoint(slider,state).bodyB.velocity,[0,2,0]);
const fixed = solveJoint(descriptor("fixed"),{...state,bodyB:{...bodyB,rotation}});
close(fixed.bodyB.angularVelocity,[0,0,-Math.PI*5]);
const angled = solveJoint(descriptor("hinge"),{...state,bodyB:{...bodyB,rotation}});
close(angled.bodyB.angularVelocity,[4,0,-Math.PI*5]);
const immobile = {...bodyA,id:"b",position:[1,2,3]};
close(solveJoint(descriptor("fixed"),{...state,bodyB:immobile}).impulse,zero);
const {registry:r} = createConstraintsFixture();
r.defineConstraint({operationId:"define",constraint:descriptor("fixed","joint",{breakPolicy:{enabled:true,force:5}})});
const snapshot = r.getSnapshot();
const result = solveJoint(r.getRecord("joint"),state);
assert.equal(result.evaluation.shouldBreak,true);
r.breakConstraint({operationId:"break",constraintId:"joint",expectedRevision:1,measurement:result.evaluation.measurement});
assert.throws(()=>solveJoint(r.getRecord("joint"),state),/Inactive/);
r.removeConstraint({operationId:"detach",constraintId:"joint"});
assert.equal(r.hasConstraint("joint"),false);
r.loadSnapshot(snapshot);
assert.deepEqual(solveJoint(r.getRecord("joint"),state),result);
assert.throws(()=>solveJoint(descriptor("motor"),state),/solveRow/);
for (const patch of [{step:0},{iterations:0},{bodyB:bodyA},{bodyB:{...bodyB,inverseInertia:[1,2,3]}}])
  assert.throws(()=>solveJoint(descriptor("fixed"),{...state,...patch}));
console.log("Coupled joints, registry break, detach and restore passed");
