import assert from "node:assert/strict";
import * as a from "nexusengine/domains/physics/articulation";
const close=(x,y)=>assert(Math.abs(x-y)<1e-10,x+" != "+y);
const bodies=["base","one","two"].map((id,i)=>({id,position:[i,0,0],principal:[1,1,1],mass:1}));
const joints=["a","b"].map((id,i)=>({id,type:"hinge",parentBodyId:bodies[i].id,
  childBodyId:bodies[i+1].id,axis:[0,0,1],anchorB:[-1,0,0]}));
const rig={id:"arm",bodies,joints};
assert.deepEqual(a.articulationTree(rig),a.articulationTree({...rig,joints:[...joints].reverse()}));
assert.throws(()=>a.articulationTree({...rig,joints:[]}));
assert.throws(()=>a.articulationTree({...rig,joints:[...joints,{...joints[1],id:"loop",childBodyId:"base"}]}));
assert.throws(()=>a.inverseDynamics({...rig,joints:[{...joints[0],anchorA:[0,0,0],anchorB:[0,0,0]},joints[1]]}),/inconsistent/);
const torques=options=>a.inverseDynamics(rig,options).efforts.map(x=>x.effort);
const [shoulder,wrist]=torques();
close(shoulder,29.43); close(wrist,9.81);
const zero=[0,0,0];
assert.deepEqual(torques({gravity:zero}),[0,0]);
const [u,v]=torques({gravity:zero,motion:{a:{acceleration:2},b:{acceleration:1}}});
// Invert the analytical mass matrix [[7,3],[3,2]].
close((2*u-3*v)/5,2); close((7*v-3*u)/5,1);
close(torques({gravity:zero,loads:{two:{force:[0,-2,0]}}})[0],4);
const q=Math.SQRT1_2;
const rotated={...joints[0],axis:[1,0,0],frames:{bodyA:{rotation:[0,0,q,q]},bodyB:{rotation:[0,0,q,q]}}};
close(a.inverseDynamics({id:"hinge",bodies:bodies.slice(0,2),joints:[rotated]},{gravity:[0,0,-1]}).efforts[0].effort,-1);
const link={...bodies[0],principal:[1,3,4],rotation:[0,0,q,q],angularAcceleration:[1,0,0]};
close(a.inverseDynamics({id:"single",bodies:[link],joints:[]},{gravity:zero}).base.torque[0],3);
const d={id:"j",bodyA:"a",bodyB:"b",type:"motor",parameters:{targetVelocity:-3,maxForce:2}};
const state={position:0,velocityA:0,velocityB:0,inverseA:0,inverseB:1,step:1/120};
close(a.jointMotor(d,state).impulse,-2/120);
close(a.jointMotor(d,state,false).impulse,0);
const limit={...d,type:"limit",parameters:{minimum:-1,maximum:1}};
for(const velocityB of [-1,1]) close(a.jointLimit(limit,{...state,position:1,velocityB}).velocityB,Math.min(0,velocityB));
const hinge={...d,type:"hinge",parameters:{axisA:[0,0,1],axisB:[0,0,1]}};
for(const sign of [1,-1]) close(a.jointState(hinge,bodies[0],{...bodies[1],rotation:[0,0,q*sign,q*sign]}).position,Math.PI/2);
const drive={...d,type:"drive",parameters:{targetPosition:1,stiffness:100,damping:20,maxForce:5}};
for(let i=0;i<600;i++) {
  state.velocityB=a.articulatedDrive(drive,state).velocityB;
  state.position+=state.velocityB*state.step;
}
assert(Math.abs(state.position-1)<1e-6);
