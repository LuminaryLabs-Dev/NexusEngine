import { continuousSphereCollision } from "../detection/detection-algorithms.js";
import { normalizeShape } from "../shape/shape-contracts.js";
import { contactNormal } from "../contact/contacts.js";
import { crossVector, dotVector as dot } from "../detection/detection-math.js";
import { normalizeDetectionVector, normalizeDetectionQuaternion } from "../detection/detection-contracts.js";

function scalar(x, max = Infinity) {
  if (!Number.isFinite(x) || x < 0 || x > max) throw new RangeError("Solver scalar out of range");
  return x;
}
function vector(v) { return normalizeDetectionVector(v, "Solver vector"); }
// Internal operands are normalized triples. Preserve overflow rejection and +0
// without repeating Array.from, per-index labels and callbacks for every impulse.
function add(a,b,k = 1) {
  const x=a[0]+k*b[0], y=a[1]+k*b[1], z=a[2]+k*b[2];
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z))
    return vector([x,y,z]);
  return [x||0,y||0,z||0];
}
function body({position,velocity,inverseMass,rotation,angularVelocity,inverseInertia}) {
  const result = {position: vector(position), velocity: vector(velocity), inverseMass: scalar(inverseMass)};
  if (rotation !== undefined || angularVelocity !== undefined || inverseInertia !== undefined) {
    result.rotation = Array.isArray(rotation) && rotation.length===4 && rotation[0]===0 && rotation[1]===0 && rotation[2]===0 && rotation[3]===1
      ? [0,0,0,1] : normalizeDetectionQuaternion(rotation);
    result.angularVelocity = vector(angularVelocity ?? [0,0,0]);
    result.inverseInertia = scalar(inverseInertia ?? 0);
  }
  return result;
}

// World-space angular velocity, XYZW orientation and isotropic inverse inertia.
function integrate(b,step) {
  if (b.inverseMass) b.position = add(b.position,b.velocity,step);
  if (!b.angularVelocity) return;
  const speed = scalar(Math.hypot(...b.angularVelocity));
  if (!speed) return;
  const half = speed*step/2, c = Math.cos(half);
  const axis = b.angularVelocity.map(x=>x/speed*Math.sin(half));
  const v = b.rotation.slice(0,3), w = b.rotation[3];
  const xyz = add(add(crossVector(axis,v),v,c),axis,w);
  b.rotation = normalizeDetectionQuaternion([...xyz,c*w-dot(axis,v)]);
}
function offset(b,point) { return point && b.angularVelocity ? add(point,b.position,-1) : null; }
function speedAt(b,r) { return r ? add(b.velocity,crossVector(b.angularVelocity,r)) : b.velocity; }
function effectiveInverse(b,r,axis) {
  if (!r) return b.inverseMass;
  const torque = crossVector(r,axis);
  return b.inverseMass + b.inverseInertia * dot(torque,torque);
}
function applyAt(b,r,impulse,sign) {
  b.velocity = add(b.velocity,impulse,sign*b.inverseMass);
  if (r) b.angularVelocity = add(b.angularVelocity,crossVector(r,impulse),sign*b.inverseInertia);
}
export function solverIteration(count) {
  if (!Number.isInteger(count) || count < 1 || count > 1024) throw new RangeError("Expected 1 to 1024 iterations");
  return count;
}
export function accumulator({delta, step, remainder = 0, limit = 8}) {
  scalar(delta);
  scalar(remainder);
  if (scalar(step) <= remainder) throw new RangeError("Invalid step or remainder");
  const total = delta + remainder;
  const ratio = total/step;
  const nearest = Math.round(ratio);
  const whole = Math.abs(ratio-nearest) <= Math.min(1e-7,Number.EPSILON*ratio) ? nearest : Math.floor(ratio);
  if (!Number.isSafeInteger(whole)) throw new RangeError("Time overflow");
  const ticks = Math.min(whole, solverIteration(limit));
  return {ticks, remainder: scalar(Math.max(0, total - whole*step)), dropped: scalar((whole-ticks)*step)};
}
export function restitutionSolver(speed, coefficient, threshold = 0) {
  scalar(speed);
  scalar(coefficient,1);
  return speed > scalar(threshold) ? speed*coefficient : 0;
}
export function frictionSolver(request, normalImpulse, coefficient) {
  return Math.min(scalar(request),scalar(normalImpulse)*scalar(coefficient));
}
export function stabilization(velocity, tolerance) {
  const v = vector(velocity);
  return Math.hypot(...v) <= scalar(tolerance) ? [0,0,0] : v;
}
export function solverConvergence(speeds, tolerance = 1e-6) {
  if (!Array.isArray(speeds)) throw new TypeError("Expected speeds");
  let residual = 0;
  for (const speed of speeds) residual = Math.max(residual,scalar(speed));
  return { residual, converged: residual <= scalar(tolerance) };
}
function apply(first,second,change,field) {
  const a = body(first), b = body(second);
  const v = vector(change);
  a[field] = add(a[field],v,-a.inverseMass);
  b[field] = add(b[field],v,b.inverseMass);
  return {a,b};
}
export function impulseSolver(a,b,impulse) { return apply(a,b,impulse,"velocity"); }
function project(a,b,n,amount) {
  const sum = scalar(a.inverseMass)+scalar(b.inverseMass);
  return apply(a,b,n.map(x => sum ? x*amount/sum : 0),"position");
}
export function positionalCorrection(a,b,normal,depth,slop = 0) {
  return project(a,b,contactNormal(normal), Math.max(0,scalar(depth)-scalar(slop)));
}
export function constraintSolver(a,b,distance) {
  const delta = add(vector(b.position),vector(a.position),-1);
  const length = Math.hypot(...delta);
  return project(a,b,length ? contactNormal(delta) : [1,0,0],scalar(distance)-length);
}
export function contactResolution(first,second,row) {
  return resolveRow(body(first),body(second),prepare(row),true);
}
function prepare({a,b,normal,point,friction=0,restitution=0,threshold=0}) {
  return {a,b,n:contactNormal(normal),witness:point===undefined ? null : vector(point),
    friction:scalar(friction),restitution:scalar(restitution,1),threshold:scalar(threshold)};
}
// Iterate over owned body copies. Normalize rows once per solve, never per sweep.
function resolveRow(a,b,{n,witness,friction,restitution,threshold},first) {
  const ra = offset(a,witness), rb = offset(b,witness);
  const relative = () => add(speedAt(b,rb),speedAt(a,ra),-1);
  const mass = axis => scalar(effectiveInverse(a,ra,axis)+effectiveInverse(b,rb,axis));
  function push(change) {
    applyAt(a,ra,change,-1);
    applyAt(b,rb,change,1);
  }
  const closing = Math.max(0,-dot(n,relative()));
  const bounce = first ? restitutionSolver(closing,restitution,threshold) : 0;
  const inverse = mass(n);
  const impulse = inverse ? (closing+bounce)/inverse : 0;
  if (!impulse) return {a,b,impulse,drag:0};
  push(n.map(x=>x*impulse));
  if (!friction) return {a,b,impulse,drag:0};
  const rel = relative();
  const tangent = add(rel,n,-dot(n,rel));
  const length = Math.hypot(...tangent);
  const axis = length ? tangent.map(x=>x/length) : tangent;
  const tangentialInverse = mass(axis);
  const drag = frictionSolver(tangentialInverse ? length/tangentialInverse : 0,impulse,friction);
  if (drag) push(axis.map(x=>-x*drag));
  return {a,b,impulse,drag};
}
function checkRows(bodies,rows) {
  if (!Array.isArray(rows)) throw new TypeError("Expected contact rows");
  for (const {a,b,normal} of rows) {
    if (a === b || !Number.isInteger(a) || !Number.isInteger(b) || !bodies[a] || !bodies[b]) throw new RangeError("Invalid body index");
    contactNormal(normal);
  }
}
export function islandSolver(inputs,rows) {
  const bodies = Array.from(inputs,body);
  checkRows(bodies,rows);
  const parents = bodies.map((_,i) => i);
  function root(i) {
    while (parents[i] !== i) {
      parents[i] = parents[parents[i]];
      i = parents[i];
    }
    return i;
  }
  const moving = b => b.inverseMass || b.inverseInertia;
  for (const {a,b} of rows) if (moving(bodies[a]) && moving(bodies[b])) parents[root(a)] = root(b);
  const groups = new Map();
  bodies.forEach((b,i) => {
    if (!moving(b)) return;
    const id = root(i);
    if (!groups.has(id)) groups.set(id,[]);
    groups.get(id).push(i);
  });
  return [...groups.values()];
}
export function sequentialImpulse(inputs,rows,iterations = 8,tolerance = 1e-6) {
  const bodies = Array.from(inputs,body);
  checkRows(bodies,rows);
  solverIteration(iterations);
  const prepared = rows.map(prepare);
  let convergence;
  for (let i=1; i<=iterations; i++) {
    for (const row of prepared) resolveRow(bodies[row.a],bodies[row.b],row,i===1);
    let residual = 0;
    for (const {a,b,n,witness:point} of prepared) {
      const va = speedAt(bodies[a],offset(bodies[a],point));
      const vb = speedAt(bodies[b],offset(bodies[b],point));
      residual = Math.max(residual,scalar(Math.max(0,dot(n,add(va,vb,-1)))));
    }
    convergence = {residual,converged:residual <= scalar(tolerance)};
    if (convergence.converged) return {bodies, iterations:i, ...convergence};
  }
  return {bodies, iterations, ...convergence};
}
// Static rows remain valid for fixed contacts. Give detection an isolated snapshot each tick.
export function fixedStepSolver(inputs,time,rows = [],iterations = 8) {
  const clock = accumulator(time);
  let bodies = Array.from(inputs,body);
  solverIteration(iterations);
  const refresh = typeof rows === "function";
  if (!refresh) checkRows(bodies,rows);
  let convergence = null;
  for (let i=0; i<clock.ticks; i++) {
    const contacts = refresh ? rows(bodies.map(body), i, time.step) : rows;
    const result = sequentialImpulse(bodies,contacts,iterations);
    convergence = {residual:result.residual, converged:result.converged};
    bodies = result.bodies;
    for (const b of bodies) integrate(b,time.step);
  }
  return {...clock,bodies,convergence};
}

// Isolated pair with constant velocities between impacts. Advance to the
// first contact, resolve, then consume the remaining time exactly once.
export function advanceSpherePair(first,second,{shapeA,shapeB,step,friction=0,restitution=0,threshold=0}) {
  if (!scalar(step)) throw new RangeError("Expected positive step");
  const material = {friction:scalar(friction),restitution:scalar(restitution,1),threshold:scalar(threshold)};
  let a = body(first), b = body(second);
  const velocity = b=>b.inverseMass ? b.velocity : [0,0,0];
  const hit = continuousSphereCollision({
    shapeA:normalizeShape(shapeA,"sphere"),shapeB:normalizeShape(shapeB,"sphere"),
    poseA:{position:a.position},poseB:{position:b.position},
    velocityA:velocity(a),velocityB:velocity(b),maxTime:step
  });
  const time = hit.intersects ? hit.timeOfImpact : step;
  integrate(a,time);
  integrate(b,time);
  let impulse = 0;
  if (hit.intersects) {
    const point = hit.pointA.map((x,i)=>x/2+hit.pointB[i]/2);
    ({a,b,impulse} = contactResolution(a,b,{normal:hit.normal,point,...material}));
    if (hit.depth>0) ({a,b} = positionalCorrection(a,b,hit.normal,hit.depth));
    integrate(a,step-time);
    integrate(b,step-time);
  }
  return {a,b,impulse,timeOfImpact:hit.intersects ? time : null};
}
export { body as normalizeSolverBody, integrate as integrateSolverBody, prepare as prepareContact };
