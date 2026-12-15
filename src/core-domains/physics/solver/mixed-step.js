import { accumulator, integrateSolverBody, normalizeSolverBody, prepareContact, restitutionSolver, solverIteration } from "./linear-solver.js";
import { alignment, angularError, inverse, product } from "./coupled-joint.js";
import { projectJointImpulse } from "./joint-row.js";
import { evaluateConstraintBreak, normalizeConstraintDescriptor, normalizeConstraintRecord } from "../constraints/constraints-contracts.js";
import {
  addVector as add, subtractVector as sub, scaleVector as mul, dotVector as dot,
  crossVector as cross, rotateVector as rotate, perpendicularVector, normalizeVector
} from "../detection/detection-math.js";

const zero = [0,0,0];
const basis = [[1,0,0],[0,1,0],[0,0,1]];
const compare = (a,b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
const moving = b => b.inverseMass || b.inverseInertia;
const speed = r => dot(sub(r.b.velocity,r.a.velocity),r.n)
  + dot(r.b.angularVelocity,r.jb) - dot(r.a.angularVelocity,r.ja);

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
  const u = perpendicularVector(n);
  const tangents = friction ? [make(u),make(cross(n,u))] : [];
  return {...pair,normal,tangents,friction,hard:[normal]};
}

function joint(pair,c,step) {
  const {a,b} = pair;
  const {type,parameters:p,frames} = c;
  const ra = rotate(frames.bodyA.position,a.rotation), rb = rotate(frames.bodyB.position,b.rotation);
  const qa = product(a.rotation,frames.bodyA.rotation), qb = product(b.rotation,frames.bodyB.rotation);
  const delta = sub(add(b.position,rb),add(a.position,ra));
  const axis = rotate(p.axisA ?? basis[0],qa);
  const u = perpendicularVector(axis), transverse = [u,cross(axis,u)];
  const linear = (n,lever=ra) => row(pair,n,cross(lever,n),cross(rb,n),dot(delta,n)/step);
  const angular = n => row(pair,zero,n,n);
  const result = {...pair,c,hard:[],soft:[]};
  if (["distance","motor","drive","spring","limit"].includes(type)) {
    const radial = type==="distance", spin = p.mode==="angular";
    const n = radial ? normalizeVector(delta,axis) : axis;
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
    const error = angularError(type,p,qa,rotationB,zero,step);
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
  const a = rows.map(r=>[...rows.map(s=>coupling(r,s)),-speed(r)-r.bias]);
  const n = a.length;
  for (let i=0;i<n;i++) {
    const pivot = a[i][i];
    if (!(pivot > Number.EPSILON*rows[i].mass*n)) return null;
    for (let k=i+1;k<n;k++) {
      const factor = a[k][i]/pivot;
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

function sweep(rows) {
  if (rows.length<=32) {
    const active = rows.filter(r=>r.mass && (!r.normal || r.lambda || speed(r)+r.bias<=0));
    while (active.length) {
      const changes = block(active);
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
      const evaluation = evaluateConstraintBreak(link.c.breakPolicy,{
        force:Math.hypot(...impulse)/step,torque:Math.hypot(...angularImpulse)/step,tickId:tick
      });
      if (evaluation.shouldBreak) active[index].enabled = false;
      report.joints.push({id:link.id,impulse,angularImpulse,evaluation});
    }
    for (const b of states) if (moving(b)) integrateSolverBody(b,step);
  }
  return {ok:true,bodies:states,steps,...clock};
}
