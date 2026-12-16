import { bindInertia, applyInverse, angularMass } from "./tensor.js";
import { accumulator, integrateSolverBody, normalizeSolverBody, prepareContact, restitutionSolver, solverIteration } from "./linear-solver.js";
import { alignment, angularError, inverse, product } from "./coupled-joint.js";
import { jointEffort, projectJointImpulse } from "./joint-row.js";
import { evaluateNormalizedBreak } from "../constraints/break-evaluation.js";
import { CONSTRAINT_BREAK_MEASUREMENT_SCHEMA, normalizeConstraintDescriptor, normalizeConstraintRecord } from "../constraints/constraints-contracts.js";
import {
  addVector as add, subtractVector as sub, scaleVector as mul, dotVector as dot,
  crossVector as cross, rotateVector as rotate, perpendicularVector, normalizeVector
} from "../detection/detection-math.js";

const zero = [0,0,0];
const basis = [[1,0,0],[0,1,0],[0,0,1]];
const compare = (a,b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
export const moving = b => b.inverseMass || b.inverseInertia || b.inversePrincipal?.some(x=>x!==0);
function speed(r) {
  const a = r.a.velocity, b = r.b.velocity, n = r.n;
  return (b[0]-a[0])*n[0]+(b[1]-a[1])*n[1]+(b[2]-a[2])*n[2]
    + dot(r.b.angularVelocity,r.jb) - dot(r.a.angularVelocity,r.ja);
}

function row(pair,n,ja,jb,bias=0) {
  const {a,b,id} = pair;
  const mass = (a.inverseMass+b.inverseMass)*dot(n,n)
    + angularMass(a,ja,ja) + angularMass(b,jb,jb);
  if (!Number.isFinite(mass+bias)) throw new RangeError("Invalid row");
  return {a,b,id,n,ja,jb,mass,bias,lambda:0,normal:false};
}

function accumulate(v,n,k) {
  v[0] += n[0]*k;
  v[1] += n[1]*k;
  v[2] += n[2]*k;
}

function setImpulse(r,value) {
  const change = value-r.lambda;
  if (!Number.isFinite(change)) throw new RangeError("Invalid impulse");
  if (!change) return;
  r.lambda = value;
  const {a,b,n,ja,jb} = r;
  accumulate(a.velocity,n,-a.inverseMass*change);
  accumulate(b.velocity,n,b.inverseMass*change);
  if (a.inversePrincipal) accumulate(a.angularVelocity,applyInverse(a,ja),-change);
  else accumulate(a.angularVelocity,ja,-a.inverseInertia*change);
  if (b.inversePrincipal) accumulate(b.angularVelocity,applyInverse(b,jb),change);
  else accumulate(b.angularVelocity,jb,b.inverseInertia*change);
}

function contact(pair,c) {
  const {n,witness,friction,restitution,threshold} = prepareContact(c);
  const {a,b} = pair;
  const make = v => row(pair,v,witness ? cross(sub(witness,a.position),v) : zero,
    witness ? cross(sub(witness,b.position),v) : zero);
  const normal = make(n);
  normal.normal = true;
  normal.bias = -restitutionSolver(Math.max(0,-speed(normal)),restitution,threshold);
  const u = friction && perpendicularVector(n);
  const tangents = friction ? [make(u),make(cross(n,u))] : [];
  return {...pair,normal,tangents,friction,hard:[normal]};
}

function isIdentity(q) {
  return q[3]===1 && q[0]===0 && q[1]===0 && q[2]===0;
}

function leverArm(position,rotation) {
  return isIdentity(rotation) ? position : rotate(position,rotation);
}

function orientation(body,local) {
  // Identity frames are overwhelmingly common. Skip quaternion work only
  // when both inputs are exactly identity (no tolerance-dependent paths).
  return isIdentity(body) && isIdentity(local) ? identity : product(body,local);
}
const identity = [0,0,0,1];

function joint(pair,c,step) {
  const {a,b} = pair;
  const {type,parameters:p,frames} = c;
  const ra = leverArm(frames.bodyA.position,a.rotation), rb = leverArm(frames.bodyB.position,b.rotation);
  const qa = orientation(a.rotation,frames.bodyA.rotation), qb = orientation(b.rotation,frames.bodyB.rotation);
  const delta = sub(add(b.position,rb),add(a.position,ra));
  const axis = p.axisA && rotate(p.axisA,qa);
  const u = (type==="hinge" || type==="slider") && perpendicularVector(axis);
  const transverse = u && [u,cross(axis,u)];
  const linear = (n,lever=ra) => row(pair,n,cross(lever,n),cross(rb,n),dot(delta,n)/step);
  const angular = n => row(pair,zero,n,n);
  const result = {...pair,c,hard:[],soft:[]};
  if (["distance","motor","drive","spring","limit"].includes(type)) {
    const radial = type==="distance", spin = p.mode==="angular";
    const n = radial ? normalizeVector(delta,rotate(basis[0],qa)) : axis;
    const r = spin ? angular(n) : linear(n,radial ? ra : add(ra,delta));
    let position = radial ? Math.hypot(...delta) : dot(delta,n);
    if (spin) {
      const q = product(product(qb,alignment(p.axisA,p.axisB)),inverse(qa));
      position = 2*Math.atan2(dot(q,axis),q[3]);
    }
    r.project = () => projectJointImpulse(type,p,position,speed(r)-r.lambda*r.mass,r.mass,step);
    result.soft.push(r);
    return result;
  }

  const slider = type==="slider";
  const lever = slider ? add(ra,delta) : ra;
  for (const n of slider ? transverse : basis) result.hard.push(linear(n,lever));
  if (type==="ball-socket") return result;
  if (type==="cone-twist") {
    const rows = basis.map(angular);
    // Project swing and twist together, allowing free motion inside the cone.
    result.cone = () => {
      const spin = sub(b.angularVelocity,a.angularVelocity);
      const bias = angularError(type,p,qa,qb,spin,step);
      return rows.map((r,i)=>r.mass ? r.lambda-(spin[i]+bias[i]/step)/r.mass : 0);
    };
    result.soft = rows;
  } else {
    const rotationB = slider ? product(qb,alignment(p.axisA,p.axisB)) : qb;
    const error = type==="fixed" && qa===identity && rotationB===identity ? zero : angularError(type,p,qa,rotationB,zero,step);
    for (const n of type==="hinge" ? transverse : basis)
      result.hard.push(row(pair,zero,n,n,dot(error,n)/step));
  }
  return result;
}

// Shared anchors with zero inverse mass and inertia never join dynamic islands.
export function groups(bodies,pairs) {
  const parents = new Map();
  for (const b of bodies) parents.set(b,b);
  function root(b) {
    while (parents.get(b)!==b) {
      parents.set(b,parents.get(parents.get(b)));
      b = parents.get(b);
    }
    return b;
  }
  for (const {a,b} of pairs) if (moving(a) && moving(b)) parents.set(root(b),root(a));
  const sets = new Map();
  function group(b) {
    const key = root(b);
    if (!sets.has(key)) sets.set(key,{ids:[],pairs:[]});
    return sets.get(key);
  }
  for (const b of bodies) if (moving(b)) group(b).ids.push(b.id);
  for (const pair of pairs) group(moving(pair.a) ? pair.a : pair.b).pairs.push(pair);
  return [...sets.values()];
}

function coupling(r,s) {
  const linear = dot(r.n,s.n);
  const entry = (b,u,v) => b.inverseMass*linear+angularMass(b,u,v);
  return (r.a===s.a ? entry(r.a,r.ja,s.ja) : r.a===s.b ? -entry(r.a,r.ja,s.jb) : 0)
       + (r.b===s.b ? entry(r.b,r.jb,s.jb) : r.b===s.a ? -entry(r.b,r.jb,s.ja) : 0);
}

// Solve J M^-1 J^T for a small active set. Redundant rows fall back to
// projection. Bound dense work independently of the size of a scene.
function block(rows,scratch,rhs) {
  const n = rows.length, a = scratch;
  for (let i=0;i<n;i++) {
    const r=rows[i], values=a[i] ??= new Float64Array(33);
    for (let j=0;j<i;j++) values[j]=a[j][i];
    values[i] = coupling(r,r);
    for (let j=i+1;j<n;j++) values[j]=coupling(r,rows[j]);
    values[n] = rhs ? rhs[i] : -speed(r)-r.bias;
  }
  for (let i=0;i<n;i++) {
    const pivot = a[i][i];
    if (!(pivot > Number.EPSILON*rows[i].mass*n)) return null;
    for (let k=i+1;k<n;k++) {
      const factor = a[k][i]/pivot;
      if (factor===0) continue;
      for (let j=i+1;j<=n;j++) a[k][j] -= factor*a[i][j];
    }
  }
  const result = scratch.solution ??= new Float64Array(32);
  for (let i=n-1;i>=0;i--) {
    let v = a[i][n];
    for (let k=i+1;k<n;k++) v -= a[i][k]*result[k];
    result[i] = v/a[i][i];
  }
  return result;
}

// The same Schur complement as block(), stored by its upper triangle.
// Build only edges sharing a movable endpoint. Cap degree and fill so a
// dense hub falls back to projection rather than allocating a scene matrix.
function sparseBlock(rows) {
  const n = rows.length;
  const matrix = Array.from({length:n},()=>new Map());
  const diagonal = new Float64Array(n);
  const rhs = new Float64Array(n);
  const incident = new Map();
  const visited = new Int32Array(n);
  for (let i=0;i<n;i++) {
    const r = rows[i];
    diagonal[i] = coupling(r,r);
    rhs[i] = -speed(r)-r.bias;
    for (const body of [r.a,r.b]) {
      if (!moving(body)) continue;
      if (!incident.has(body)) incident.set(body,[]);
      const neighbors = incident.get(body);
      if (neighbors.length >= 512) return null;
      for (const j of neighbors) {
        // A pair of rows may share both endpoints. coupling includes both.
        if (visited[j]===i) continue;
        visited[j] = i;
        const value = coupling(rows[j],r);
        if (value) matrix[j].set(i,value);
      }
      neighbors.push(i);
    }
  }
  let budget = Math.min(n*1536,4_000_000);
  for (let i=0;i<n;i++) {
    const pivot = diagonal[i], row = matrix[i];
    budget -= row.size*row.size;
    if (budget<0) return null;
    // An identical equality may reduce to 0 = 0. Leave its impulse
    // unchanged, then check *every* original row in the residual pass.
    if (!row.size && !rows[i].normal && Math.abs(pivot)<=Number.EPSILON*rows[i].mass*n &&
        Math.abs(rhs[i])<=Number.EPSILON*n) {
      rhs[i] = 0;
      diagonal[i] = 1;
      continue;
    }
    if (!(pivot>Number.EPSILON*rows[i].mass*n)) return null;
    for (const [j,value] of row) {
      const factor = value/pivot;
      diagonal[j] -= factor*value;
      rhs[j] -= factor*rhs[i];
      for (const [k,other] of row) if (k>j) {
        const next = (matrix[j].get(k) ?? 0)-factor*other;
        if (next) matrix[j].set(k,next);
        else matrix[j].delete(k);
      }
    }
  }
  for (let i=n-1;i>=0;i--) {
    for (const [k,value] of matrix[i]) rhs[i] -= value*rhs[k];
    rhs[i] /= diagonal[i];
  }
  return rhs;
}

function sweep(rows,scratch) {
  if (rows.length) {
    const active = scratch.active ??= [];
    active.length = 0;
    for (const r of rows) if (r.mass && (!r.normal || r.lambda || speed(r)+r.bias<=0)) active.push(r);
    // Bound large active-set retries per sweep. The next sweep revisits
    // any remaining changes in contact membership.
    let attempts = rows.length<=32 ? rows.length : 4;
    while (active.length && attempts-- > 0) {
      const changes = active.length<=32 ? block(active,scratch) : sparseBlock(active);
      if (!changes) break;
      const drop = active.findIndex((r,i)=>r.normal && r.lambda+changes[i]<0);
      if (drop<0) {
        active.forEach((r,i)=>setImpulse(r,r.lambda+changes[i]));
        return;
      }
      setImpulse(active.splice(drop,1)[0],0);
    }
  }
  for (const r of rows) if (r.mass) {
    const value = r.lambda-(speed(r)+r.bias)/r.mass;
    setImpulse(r,r.normal ? Math.max(0,value) : value);
  }
}

function project(pair) {
  if (pair.cone) return pair.cone();
  if (pair.soft) return pair.soft.map(r=>r.project());
  const values = pair.tangents.map(r=>r.mass ? r.lambda-speed(r)/r.mass : 0);
  const length = Math.hypot(...values), cap = pair.friction*pair.normal.lambda;
  return length>cap ? values.map(v=>v*cap/length) : values;
}

// When six independent hard rows lock the motion of one body, the slip
// velocity is fixed. Solve the sliding direction and the normal load
// together, including the change of support due to tangential friction.
function lockedSlip(hard,hit,scratch) {
  const {normal,tangents,friction} = hit;
  if (!normal.lambda || tangents.some(t=>!t.mass || t.lambda)) return false;
  const [u,v] = tangents;
  const x = -speed(u)/u.mass, y = -speed(v)/v.mass;
  const length = Math.hypot(x,y);
  if (!length) return false;
  const a = friction*x/length, b = friction*y/length;
  const response = block(hard,scratch,hard.map(r=>-a*coupling(r,u)-b*coupling(r,v)));
  if (!response) return false;
  const load = normal.lambda/(1-response[hard.indexOf(normal)]);
  if (!(load>0 && Number.isFinite(load))) return false;
  hard.forEach((r,i)=>setImpulse(r,r.lambda+response[i]*load));
  setImpulse(u,a*load);
  setImpulse(v,b*load);
  return true;
}

// Extrapolate a slowly contracting fixed point using recent differences
// of projected impulses. Orthonormalize only independent directions and
// restart after each extrapolation. The ordinary residual pass still
// checks all original equations, including the friction disk.
function accelerate(rows) {
  const history = [];
  let prior = rows.map(r=>r.lambda);
  const inner = (a,b) => a.reduce((v,x,j)=>v+x*b[j],0);
  return () => {
    const next = rows.map(r=>r.lambda);
    const delta = next.map((x,j)=>x-prior[j]);
    history.push({next,delta});
    prior = next;
    if (history.length<4) return;
    const basis = [], trial = next.slice();
    const last = history.pop();
    while (history.length) {
      const prev = history.pop();
      const d = last.delta.map((x,j)=>x-prev.delta[j]);
      const w = last.next.map((x,j)=>x-prev.next[j]);
      const magnitude = Math.sqrt(inner(d,d));
      for (const q of basis) {
        const scale = inner(d,q.d);
        for (let j=0;j<rows.length;j++) {
          d[j] -= scale*q.d[j];
          w[j] -= scale*q.w[j];
        }
      }
      const norm = Math.sqrt(inner(d,d));
      if (!(norm>1e-8*magnitude)) continue;
      for (let j=0;j<rows.length;j++) { d[j]/=norm; w[j]/=norm; }
      basis.push({d,w});
      const scale = inner(delta,d);
      for (let j=0;j<rows.length;j++) trial[j] -= scale*w[j];
    }
    if (trial.some((x,j)=>!Number.isFinite(x) || (rows[j].normal && x<0))) return;
    const change = trial.map((x,j)=>x-next[j]);
    if (inner(change,change)>4096*inner(delta,delta)) return;
    rows.forEach((r,j)=>setImpulse(r,trial[j]));
    prior = trial;
  };
}

function solveIsland({ids,pairs},iterations,tolerance,scratch) {
  if (pairs.length===1 && pairs[0].normal && !pairs[0].tangents.length) {
    // An independent frictionless row has a closed-form projected solution.
    const r = pairs[0].normal;
    let residual;
    for (let i=1;i<=iterations;i++) {
      if (r.mass) setImpulse(r,Math.max(0,r.lambda-(speed(r)+r.bias)/r.mass));
      const error = speed(r)+r.bias;
      residual = r.lambda ? Math.abs(error) : Math.max(0,-error);
      if (!Number.isFinite(residual)) throw new RangeError("Nonfinite residual");
      const converged = residual<=tolerance;
      if (converged || i===iterations) return {ids,iterations:i,residuals:{contact:residual,translation:0,angular:0},
        residual,converged,offendingRowIds:converged ? [] : [r.id]};
    }
  }
  const hard = scratch.hard ??= [], soft = scratch.soft ??= [];
  hard.length = soft.length = 0;
  for (const p of pairs) {
    for (const r of p.hard) hard.push(r);
    if ((p.soft ?? p.tangents).length) soft.push(p);
  }
  const hit = pairs.length===2 && ids.length===1 && pairs.find(p=>p.tangents?.length);
  const locked = hit && hard.length===6 && soft.length===1;
  let report, extrapolate;
  for (let i=1;i<=iterations;i++) {
    if (i===9 && hit && hard.length===4) extrapolate = accelerate([...hard,...soft.flatMap(p=>p.soft ?? p.tangents)]);
    sweep(hard,scratch);
    if (locked) lockedSlip(hard,hit,scratch);
    for (const p of soft) {
      const values = project(p);
      (p.soft ?? p.tangents).forEach((r,j)=>setImpulse(r,values[j]));
    }
    extrapolate?.();
    const residuals = {contact:0,translation:0,angular:0};
    let failed;
    function measure(r,error,contact) {
      const kind = contact ? "contact" : r.n===zero ? "angular" : "translation";
      if (!Number.isFinite(error)) throw new RangeError("Nonfinite residual");
      residuals[kind] = Math.max(residuals[kind],error);
      if (error>tolerance) (failed ??= new Set()).add(r.id);
    }
    for (const r of hard) {
      const error = speed(r)+r.bias;
      measure(r,r.normal && !r.lambda ? Math.max(0,-error) : Math.abs(error),r.normal);
    }
    for (const p of soft) {
      const values = project(p);
      (p.soft ?? p.tangents).forEach((r,j)=>measure(r,Math.abs(values[j]-r.lambda)*r.mass,p.normal));
    }
    report = {ids,iterations:i,residuals,residual:Math.max(residuals.contact,residuals.translation,residuals.angular),
      converged:!failed,offendingRowIds:failed ? [...failed] : []};
    if (report.converged) break;
  }
  return report;
}

function sum(rows,key) {
  const result = [0,0,0];
  for (const r of rows) if (key==="n" || r.n===zero) accumulate(result,r[key],r.lambda);
  return result;
}
function unique(entries) {
  entries.sort(compare);
  entries.forEach(({id},i)=>{
    if (typeof id!=="string" || !id.trim() || id===entries[i-1]?.id) throw new RangeError("Invalid or duplicate solver ID");
  });
  return entries;
}

function describe(c) {
  const record = c.constraint ? normalizeConstraintRecord(c) : null;
  const d = record?.constraint ?? normalizeConstraintDescriptor(c);
  return {id:d.id,d,enabled:!record || record.status==="enabled"};
}

// Capture immutable topology, never live bodies, impulses or break state.
// The caller prepares a fresh function whenever registry revisions change.
export function prepareCoupled(joints) {
  const topology = unique(joints.map(describe));
  return input => {
    if (input.joints !== undefined) throw new TypeError("Prepared solver already owns its joint descriptors");
    return solve(input,topology);
  };
}

export function solveCoupled(input) {
  return solve(input);
}

function solve({bodies,contacts=[],joints=[],step,tickId=0,iterations=48,tolerance=1e-10,delta=step,remainder=0,limit=8},topology) {
  solverIteration(iterations);
  const clock = accumulator({delta,step,remainder,limit});
  if (!Number.isSafeInteger(tickId) || tickId<0 || !Number.isSafeInteger(tickId+clock.ticks)
    || !Number.isFinite(tolerance) || tolerance<0) throw new RangeError("Invalid coupled clock or tolerance");
  const inputs = bodies.map(b=>{
    const state = normalizeSolverBody(b.angularVelocity == null ? {...b,angularVelocity:zero} : b);
    bindInertia(state,b);
    state.id = b.id;
    return state;
  });
  const states = unique([...inputs]);
  // Only velocities are edited in place. Integration replaces pose arrays.
  const original = states.map(b=>({position:b.position,velocity:b.velocity.slice(),inverseMass:b.inverseMass,
    rotation:b.rotation,angularVelocity:b.angularVelocity.slice(),...(b.inversePrincipal ? {inversePrincipal:b.inversePrincipal,inertiaOrientation:b.inertiaOrientation} : {inverseInertia:b.inverseInertia}),id:b.id}));
  const byId = new Map();
  for (const b of states) byId.set(b.id,b);
  const lookup = key => Number.isInteger(key) ? inputs[key] : byId.get(key);
  function pair(a,b,id) {
    if (!a || !b || a===b) throw new RangeError("Invalid solver endpoints");
    return {a,b,id};
  }
  const descriptors = (topology ?? unique(joints.map(describe))).map(({d,enabled}) =>
    ({...pair(byId.get(d.bodyA),byId.get(d.bodyB),d.id),d,enabled}));
  function prepareRows(rows,refresh) {
    const resolve = key => refresh && Number.isInteger(key) ? states[key] : lookup(key);
    return unique(rows.map(c=>{
      if (c.sensor!==undefined && typeof c.sensor!=="boolean") throw new TypeError("Invalid sensor flag");
      const a = resolve(c.a), b = resolve(c.b);
      const id = c.id ?? JSON.stringify([a?.id,b?.id,c.point,c.normal]);
      return {...pair(a,b,id),c};
    })).filter(p=>!p.c.sensor).map(p=>contact(p,p.c));
  }
  const refresh = typeof contacts==="function";
  if (!clock.ticks && !refresh) prepareRows(contacts,false);
  const steps = [], scratch = [];
  for (let k=0;k<clock.ticks;k++) {
    const tick = tickId+k;
    const hits = prepareRows(refresh ? contacts(structuredClone(states),tick,step) : contacts,refresh);
    const active = descriptors.filter(p=>p.enabled);
    const links = active.map(p=>joint(p,p.d,step));
    const islands = groups(states,[...hits,...links]).map(g=>solveIsland(g,iterations,tolerance,scratch));
    const report = {tickId:tick,islands,contacts:hits.map(h=>({id:h.id,a:h.a.id,b:h.b.id,
      normalImpulse:h.normal.lambda,tangentImpulse:sum(h.tangents,"n")})),joints:[]};
    steps.push(report);
    if (islands.some(g=>!g.converged))
      return {ok:false,bodies:original,steps,ticks:0,dropped:0,remainder,failedStepId:tick};
    for (const [index,link] of links.entries()) {
      const all = [...link.hard,...link.soft];
      const impulse = sum(all,"n"), angularImpulse = sum(all,"jb");
      let force = Math.hypot(...impulse)/step, torque = Math.hypot(...angularImpulse)/step;
      // A rotated unit axis need not round to exactly unit length. Use
      // the actual scalar row for a single bounded coordinate, preserving
      // equality at the impulse cap without relaxing the break threshold.
      if (link.c.type==="motor" || link.c.type==="drive") {
        const p = link.c.parameters, angular = p.mode==="angular";
        const effort = jointEffort(p,link.soft[0].lambda,step);
        if (angular) torque = effort;
        else force = effort;
      }
      if (!Number.isFinite(force) || !Number.isFinite(torque)) throw new RangeError("Joint reaction overflow");
      const evaluation = evaluateNormalizedBreak(link.c.breakPolicy,{
        schema:CONSTRAINT_BREAK_MEASUREMENT_SCHEMA,force,torque,tickId:tick
      });
      if (evaluation.shouldBreak) active[index].enabled = false;
      report.joints.push({id:link.id,impulse,angularImpulse,evaluation});
    }
    for (const b of states) if (moving(b)) integrateSolverBody(b,step);
  }
  return {ok:true,bodies:states,steps,...clock};
}
