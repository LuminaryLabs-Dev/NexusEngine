import { contactNormal } from "../contact/contacts.js";
import { normalizeDetectionVector } from "../detection/detection-contracts.js";

function scalar(x, max = Infinity) {
  if (!Number.isFinite(x) || x < 0 || x > max) throw new RangeError("Solver scalar out of range");
  return x;
}
function vector(v) { return normalizeDetectionVector(v, "Solver vector"); }
function add(a,b,k = 1) { return vector(a.map((x,i) => x + k*b[i])); }
function dot(a,b) { return a.reduce((s,x,i) => s+x*b[i],0); }
function body({position,velocity,inverseMass}) {
  return {position: vector(position), velocity: vector(velocity), inverseMass: scalar(inverseMass)};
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
export function contactResolution(first,second,{normal,friction = 0,restitution = 0,threshold = 0}) {
  const a = body(first), b = body(second), n = contactNormal(normal);
  const rel = add(b.velocity,a.velocity,-1);
  const speed = dot(n,rel), closing = Math.max(0,-speed);
  const bounce = restitutionSolver(closing,restitution,threshold);
  const mass = scalar(a.inverseMass+b.inverseMass);
  const impulse = mass ? (closing+bounce)/mass : 0;
  const tangent = add(rel,n,-speed);
  const length = Math.hypot(...tangent);
  const drag = frictionSolver(mass ? length/mass : 0,impulse,friction);
  const change = add(n.map(x => x*impulse),tangent,length ? -drag/length : 0);
  return {...impulseSolver(a,b,change), impulse, drag};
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
  for (const {a,b} of rows) if (bodies[a].inverseMass && bodies[b].inverseMass) parents[root(a)] = root(b);
  const groups = new Map();
  bodies.forEach(({inverseMass},i) => {
    if (!inverseMass) return;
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
  let convergence;
  for (let i=1; i<=iterations; i++) {
    for (const row of rows) {
      const {a,b} = row;
      const result = contactResolution(bodies[a],bodies[b],i===1 ? row : {...row,restitution:0});
      bodies[a] = result.a;
      bodies[b] = result.b;
    }
    convergence = solverConvergence(rows.map(({a,b,normal}) =>
      Math.max(0,dot(contactNormal(normal),add(bodies[a].velocity,bodies[b].velocity,-1)))), tolerance);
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
    for (const b of bodies) if (b.inverseMass) b.position = add(b.position,b.velocity,time.step);
  }
  return {...clock,bodies,convergence};
}
