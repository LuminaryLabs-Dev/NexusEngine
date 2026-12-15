import { accumulator, integrateSolverBody, normalizeSolverBody, prepareContact, restitutionSolver, solverIteration } from "./linear-solver.js";
import { alignment, angularError, inverse, product } from "./coupled-joint.js";
import { projectJointImpulse } from "./joint-row.js";
import { evaluateNormalizedBreak } from "../constraints/break-evaluation.js";
import { CONSTRAINT_BREAK_MEASUREMENT_SCHEMA, normalizeConstraintDescriptor, normalizeConstraintRecord } from "../constraints/constraints-contracts.js";
import {
  addVector as add, subtractVector as sub, scaleVector as mul, dotVector as dot,
  crossVector as cross, rotateVector as rotate, perpendicularVector, normalizeVector
} from "../detection/detection-math.js";

const zero = [0,0,0];
const basis = [[1,0,0],[0,1,0],[0,0,1]];
const compare = (a,b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
const moving = b => b.inverseMass || b.inverseInertia;
function speed(r) {
  const a = r.a.velocity, b = r.b.velocity, n = r.n;
  return (b[0]-a[0])*n[0]+(b[1]-a[1])*n[1]+(b[2]-a[2])*n[2]
    + dot(r.b.angularVelocity,r.jb) - dot(r.a.angularVelocity,r.ja);
}

function row(pair,n,ja,jb,bias=0) {
  const {a,b,id} = pair;
  const mass = (a.inverseMass+b.inverseMass)*dot(n,n)
    + a.inverseInertia*dot(ja,ja) + b.inverseInertia*dot(jb,jb);
  if (!Number.isFinite(mass+bias)) throw new RangeError("Invalid row");
  return {a,b,id,n,ja,jb,mass,bias,lambda:0};
}

function setImpulse(r,value) {
  const change = value-r.lambda;
  if (!Number.isFinite(change)) throw new RangeError("Invalid impulse");
  if (!change) return;
  r.lambda = value;
  const {a,b,n,ja,jb} = r;
  a.velocity = sub(a.velocity,mul(n,a.inverseMass*change));
  b.velocity = add(b.velocity,mul(n,b.inverseMass*change));
  a.angularVelocity = sub(a.angularVelocity,mul(ja,a.inverseInertia*change));
  b.angularVelocity = add(b.angularVelocity,mul(jb,b.inverseInertia*change));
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

function orientation(body,local) {
  // Identity frames are overwhelmingly common. Skip quaternion work only
  // when both inputs are exactly identity (no tolerance-dependent paths).
  return body[3]===1 && local[3]===1 && body[0]===0 && body[1]===0 && body[2]===0 &&
    local[0]===0 && local[1]===0 && local[2]===0 ? identity : product(body,local);
}
const identity = [0,0,0,1];

function joint(pair,c,step) {
  const {a,b} = pair;
  const {type,parameters:p,frames} = c;
  const ra = rotate(frames.bodyA.position,a.rotation), rb = rotate(frames.bodyB.position,b.rotation);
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
      result.hard.push({...angular(n),bias:dot(error,n)/step});
  }
  return result;
}

// Shared anchors with zero inverse mass and inertia never join dynamic islands.
function groups(bodies,pairs) {
  const parents = new Map(bodies.map(b=>[b,b]));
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
  const entry = (b,u,v) => b.inverseMass*linear+b.inverseInertia*dot(u,v);
  return (r.a===s.a ? entry(r.a,r.ja,s.ja) : r.a===s.b ? -entry(r.a,r.ja,s.jb) : 0)
       + (r.b===s.b ? entry(r.b,r.jb,s.jb) : r.b===s.a ? -entry(r.b,r.jb,s.ja) : 0);
}

// Solve J M^-1 J^T for a small active set. Redundant rows fall back to
// projection. Bound dense work independently of the size of a scene.
function block(rows) {
  const n = rows.length, a = [];
  for (let i=0;i<n;i++) {
    const r=rows[i], values=[];
    for (let j=0;j<i;j++) values.push(a[j][i]);
    values.push(coupling(r,r));
    for (let j=i+1;j<n;j++) values.push(coupling(r,rows[j]));
    values.push(-speed(r)-r.bias);
    a.push(values);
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
  const result = [];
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

function sweep(rows) {
  if (rows.length) {
    const active = rows.filter(r=>r.mass && (!r.normal || r.lambda || speed(r)+r.bias<=0));
    // Bound large active-set retries per sweep. The next sweep revisits
    // any remaining changes in contact membership.
    let attempts = rows.length<=32 ? rows.length : 4;
    while (active.length && attempts-- > 0) {
      const changes = active.length<=32 ? block(active) : sparseBlock(active);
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

function solveIsland({ids,pairs},iterations,tolerance) {
  const hard = pairs.flatMap(p=>p.hard);
  const soft = pairs.filter(p=>(p.soft ?? p.tangents).length);
  let report;
  for (let i=1;i<=iterations;i++) {
    sweep(hard);
    for (const p of soft) {
      const values = project(p);
      (p.soft ?? p.tangents).forEach((r,j)=>setImpulse(r,values[j]));
    }
    const residuals = {contact:0,translation:0,angular:0}, failed = new Set();
    function measure(r,error,contact) {
      const kind = contact ? "contact" : r.n===zero ? "angular" : "translation";
      if (!Number.isFinite(error)) throw new RangeError("Nonfinite residual");
      residuals[kind] = Math.max(residuals[kind],error);
      if (error>tolerance) failed.add(r.id);
    }
    for (const r of hard) {
      const error = speed(r)+r.bias;
      measure(r,r.normal && !r.lambda ? Math.max(0,-error) : Math.abs(error),r.normal);
    }
    for (const p of soft) {
      const values = project(p);
      (p.soft ?? p.tangents).forEach((r,j)=>measure(r,Math.abs(values[j]-r.lambda)*r.mass,p.normal));
    }
    report = {ids,iterations:i,residuals,residual:Math.max(...Object.values(residuals)),
      converged:!failed.size,offendingRowIds:[...failed]};
    if (report.converged) break;
  }
  return report;
}

const sum = (rows,key) => rows.reduce((v,r)=>add(v,mul(r[key],r.lambda)),zero);
function unique(entries) {
  entries.sort(compare);
  entries.forEach(({id},i)=>{
    if (typeof id!=="string" || !id.trim() || id===entries[i-1]?.id) throw new RangeError("Invalid or duplicate solver ID");
  });
  return entries;
}

export function solveCoupled({bodies,contacts=[],joints=[],step,tickId=0,iterations=48,tolerance=1e-10,delta=step,remainder=0,limit=8}) {
  solverIteration(iterations);
  const clock = accumulator({delta,step,remainder,limit});
  if (!Number.isSafeInteger(tickId) || tickId<0 || !Number.isSafeInteger(tickId+clock.ticks)
    || !Number.isFinite(tolerance) || tolerance<0) throw new RangeError("Invalid coupled clock or tolerance");
  const inputs = bodies.map(b=>({...normalizeSolverBody({...b,angularVelocity:b.angularVelocity ?? zero}),id:b.id}));
  const states = unique([...inputs]);
  // Impulses and integration replace arrays, leaving the initial vectors intact.
  const original = states.map(b=>({...b}));
  const byId = new Map(states.map(b=>[b.id,b]));
  const lookup = key => Number.isInteger(key) ? inputs[key] : byId.get(key);
  function pair(a,b,id) {
    if (!a || !b || a===b) throw new RangeError("Invalid solver endpoints");
    return {a,b,id};
  }
  const descriptors = unique(joints.map(c=>{
    const record = c.constraint ? normalizeConstraintRecord(c) : null;
    const d = record?.constraint ?? normalizeConstraintDescriptor(c);
    return {...pair(byId.get(d.bodyA),byId.get(d.bodyB),d.id),d,enabled:!record || record.status==="enabled"};
  }));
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
  const steps = [];
  for (let k=0;k<clock.ticks;k++) {
    const tick = tickId+k;
    const hits = prepareRows(refresh ? contacts(structuredClone(states),tick,step) : contacts,refresh);
    const active = descriptors.filter(p=>p.enabled);
    const links = active.map(p=>joint(p,p.d,step));
    const islands = groups(states,[...hits,...links]).map(g=>solveIsland(g,iterations,tolerance));
    const report = {tickId:tick,islands,contacts:hits.map(h=>({id:h.id,a:h.a.id,b:h.b.id,
      normalImpulse:h.normal.lambda,tangentImpulse:sum(h.tangents,"n")})),joints:[]};
    steps.push(report);
    if (islands.some(g=>!g.converged))
      return {ok:false,bodies:original,steps,ticks:0,dropped:0,remainder,failedStepId:tick};
    for (const [index,link] of links.entries()) {
      const all = [...link.hard,...link.soft];
      const impulse = sum(all,"n"), angularImpulse = sum(all.filter(r=>r.n===zero),"jb");
      let force = Math.hypot(...impulse)/step, torque = Math.hypot(...angularImpulse)/step;
      // A rotated unit axis need not round to exactly unit length. Use
      // the actual scalar row for a single bounded coordinate, preserving
      // equality at the impulse cap without relaxing the break threshold.
      if (link.c.type==="motor" || link.c.type==="drive") {
        const p = link.c.parameters, angular = p.mode==="angular";
        const cap = angular ? p.maxTorque : p.maxForce;
        const applied = Math.abs(link.soft[0].lambda);
        const effort = applied>0 && applied===cap*step ? cap : applied/step;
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
