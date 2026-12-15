import { normalizeSolverBody, solverIteration } from "./linear-solver.js";
import {
  normalizeConstraintDescriptor, normalizeConstraintRecord,
  normalizeConstraintQuaternion, evaluateConstraintBreak
} from "../constraints/constraints-contracts.js";
import {
  addVector as add, subtractVector as sub, scaleVector as mul,
  dotVector as dot, crossVector as cross, rotateVector as rotate,
  perpendicularVector, normalizeVector
} from "../detection/detection-math.js";

const basis = [[1,0,0],[0,1,0],[0,0,1]];
const zero = [0,0,0];
const length = v => Math.hypot(...v);
const inverse = ([x,y,z,w]) => [-x,-y,-z,w];

function product(a,b) {
  const v = add(cross(a,b),add(mul(a,b[3]),mul(b,a[3])));
  return normalizeConstraintQuaternion([...v,a[3]*b[3]-dot(a,b)]);
}

function alignment(from,to) {
  const normal = cross(from,to);
  const angle = Math.atan2(length(normal),dot(from,to));
  const axis = normalizeVector(normal,perpendicularVector(from));
  return [...mul(axis,Math.sin(angle/2)),Math.cos(angle/2)];
}

function angularError(type,p,qa,qb,spin,step) {
  if (type==="ball-socket") return null;
  if (type==="fixed" || type==="slider") {
    const q = product(qb,inverse(qa));
    const v = q.slice(0,3);
    return mul(normalizeVector(v),2*Math.atan2(length(v),q[3]));
  }
  const a = rotate(p.axisA,qa), b = rotate(p.axisB,qb);
  const swing = alignment(a,b);
  const axis = normalizeVector(swing.slice(0,3),perpendicularVector(a));
  const error = mul(axis,2*Math.atan2(length(swing.slice(0,3)),swing[3]));
  if (type==="hinge") return error;
  // Remove swing before measuring twist. Different local axes use the
  // shortest rotation between the two rest directions as zero twist.
  const aligned = product(qb,alignment(p.axisA,p.axisB));
  const relative = product(product(inverse(swing),aligned),inverse(qa));
  const twist = 2*Math.atan2(dot(relative,a),relative[3]);
  const axial = dot(spin,a);
  const predicted = add(error,mul(sub(spin,mul(a,axial)),step));
  const limit = Math.min(length(predicted),p.coneAngle);
  const target = Math.min(p.twistMaximum,Math.max(p.twistMinimum,twist+axial*step));
  return add(sub(error,mul(normalizeVector(predicted),limit)),mul(a,twist-target));
}

function endpoint(state,id,frame) {
  if (!state || state.id!==id) throw new RangeError("Joint body identity mismatch");
  const body = normalizeSolverBody({...state,angularVelocity:state.angularVelocity ?? zero});
  return {
    body, arm:rotate(frame.position,body.rotation),
    orientation:product(body.rotation,frame.rotation)
  };
}

// One velocity solve. Integrating poses and committing break commands remain
// the caller's responsibilities. Each row sees all prior impulses.
export function solveJoint(input,{bodyA,bodyB,step,tickId=0,iterations=16}) {
  if (!Number.isFinite(step) || step<=0) throw new RangeError("Invalid joint step");
  solverIteration(iterations);
  const record = input?.constraint ? normalizeConstraintRecord(input) : null;
  if (record && record.status!=="enabled") throw new RangeError("Inactive constraint");
  const joint = record?.constraint ?? normalizeConstraintDescriptor(input);
  const {type,parameters:p,frames} = joint;
  if (!["fixed","ball-socket","hinge","slider","cone-twist"].includes(type))
    throw new RangeError("Single-axis joint requires solveRow");
  const {body:a,arm:ra,orientation:qa} = endpoint(bodyA,joint.bodyA,frames.bodyA);
  const {body:b,arm:rb,orientation:qb} = endpoint(bodyB,joint.bodyB,frames.bodyB);
  const delta = sub(add(b.position,rb),add(a.position,ra));
  const axis = rotate(p.axisA ?? basis[0],qa);
  const u = perpendicularVector(axis), transverse = [u,cross(axis,u)];
  const slider = type==="slider";
  // The slider's free line rotates with A. Evaluate A's velocity at B.
  const lever = slider ? add(ra,delta) : ra;
  const rotationB = slider ? product(qb,alignment(p.axisA,p.axisB)) : qb;
  const linear = (slider ? transverse : basis).map(n=>({
    n, ja:cross(lever,n), jb:cross(rb,n), bias:dot(delta,n)/step
  }));
  const angular = type==="hinge" ? transverse : basis;
  let impulse = [0,0,0], angularImpulse = [0,0,0];
  for (let i=0;i<iterations;i++) {
    for (const {n,ja,jb,bias} of linear) {
      const mass = a.inverseMass+b.inverseMass+a.inverseInertia*dot(ja,ja)+b.inverseInertia*dot(jb,jb);
      if (!mass) continue;
      const speed = dot(sub(b.velocity,a.velocity),n)+dot(b.angularVelocity,jb)-dot(a.angularVelocity,ja);
      const j = -(speed+bias)/mass;
      a.velocity = sub(a.velocity,mul(n,j*a.inverseMass));
      b.velocity = add(b.velocity,mul(n,j*b.inverseMass));
      a.angularVelocity = sub(a.angularVelocity,mul(ja,j*a.inverseInertia));
      b.angularVelocity = add(b.angularVelocity,mul(jb,j*b.inverseInertia));
      impulse = add(impulse,mul(n,j));
    }
    const inertia = a.inverseInertia+b.inverseInertia;
    if (!inertia || type==="ball-socket") continue;
    const spin = sub(b.angularVelocity,a.angularVelocity);
    const bias = angularError(type,p,qa,rotationB,spin,step);
    for (const n of angular) {
      const j = -(dot(spin,n)+dot(bias,n)/step)/inertia;
      a.angularVelocity = sub(a.angularVelocity,mul(n,j*a.inverseInertia));
      b.angularVelocity = add(b.angularVelocity,mul(n,j*b.inverseInertia));
      angularImpulse = add(angularImpulse,mul(n,j));
    }
  }
  const evaluation = evaluateConstraintBreak(joint.breakPolicy,{
    force:length(impulse)/step, torque:length(angularImpulse)/step, tickId
  });
  return {
    bodyA:{...normalizeSolverBody(a),id:joint.bodyA},
    bodyB:{...normalizeSolverBody(b),id:joint.bodyB},
    impulse, angularImpulse, evaluation
  };
}

export { alignment, product, inverse, angularError };
