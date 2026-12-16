// Independent single-body islands with a common fixed anchor can share one
// numeric buffer per worker. The worker runs the same mixed solver and returns
// the same diagnostics. Any extra row or tensor uses the general job path.
import { solveCoupled } from "../solver/mixed-step.js";
import { byId, compare, canonical, frameKey, index, unique, requireValue as check } from "../integration/integration-contracts.js";

const stride=22, resultStride=19;
const allocationTimes=new WeakMap();
export const allocationTime=data=>allocationTimes.get(data)??0;
function allocate(length) {
  const start=performance.now();
  const data=new Float64Array(length);
  allocationTimes.set(data,performance.now()-start);
  return data;
}
const bodyFields=new Set(["id","rotation","position","velocity","angularVelocity","inverseMass","inverseInertia"]);
const rowFields=new Set(["id","a","b","normal","point"]);
function exact(row,fields) {
  for(const key in row) if (!fields.has(key)) return false;
  return true;
}
function array(v,n) {
  return Array.isArray(v) && v.length===n && v.every(Number.isFinite);
}
export function packIndependent(key,attempt,input,count,capacity) {
  const {bodies,contacts,joints,step}=input;
  if (bodies.length<9 || joints?.length || contacts?.length!==bodies.length-1 ||
    Object.keys(input).some(k=>!["bodies","contacts","joints","step","tickId"].includes(k))) return null;
  const ids=unique(bodies);
  const anchors=bodies.filter(b=>!b.inverseMass && !b.inverseInertia);
  if (anchors.length!==1 || bodies.some(b=>!exact(b,bodyFields) || !array(b.rotation,4) ||
    !array(b.position,3) || !array(b.velocity,3) || !array(b.angularVelocity,3) ||
    !Number.isFinite(b.inverseMass) || !Number.isFinite(b.inverseInertia))) return null;
  const anchor=anchors[0], seen=new Set();
  unique(contacts);
  for (const c of contacts) {
    if (!exact(c,rowFields) || c.a!==anchor.id || !ids.has(c.b) || c.b===anchor.id || seen.has(c.b) ||
      !array(c.normal,3) || !array(c.point,3)) return null;
    seen.add(c.b);
  }
  check(contacts.length<=index(capacity),"saturated queue");
  const lanes=[],n=Math.min(contacts.length,count);
  for (let lane=0;lane<n;lane++) {
    const length=Math.ceil((contacts.length-lane)/n);
    const data=allocate(length*stride),names=[];
    for (let i=lane,k=0;i<contacts.length;i+=n,k+=stride) {
      const c=contacts[i],b=ids.get(c.b);
      names.push(b.id,c.id);
      data.set(b.position,k); data.set(b.velocity,k+3); data.set(b.rotation,k+6); data.set(b.angularVelocity,k+10);
      data[k+13]=b.inverseMass; data[k+14]=b.inverseInertia;
      data.set(c.normal,k+15); data.set(c.point,k+18);
      data[k+21]=i;
    }
    lanes.push({packed:true,key:{...frameKey(key),attempt:index(attempt),lane},anchor,step,names,data,length});
  }
  return lanes;
}
function triple(data,k) {return [data[k],data[k+1],data[k+2]];}
function motion(id,data,k) {
  return {id,position:triple(data,k),velocity:triple(data,k+3),
    rotation:[data[k+6],data[k+7],data[k+8],data[k+9]],angularVelocity:triple(data,k+10)};
}
export function solvePacked({anchor,key,step,names,data,length}) {
  const inputs=[anchor],contacts=[],offsets=new Map(),rowOffsets=new Map();
  for (let i=0;i<length;i++) {
    const k=i*stride,id=names[2*i],row=names[2*i+1];
    inputs.push({...motion(id,data,k),inverseMass:data[k+13],inverseInertia:data[k+14]});
    contacts.push({id:row,a:anchor.id,b:id,normal:triple(data,k+15),point:triple(data,k+18)});
    offsets.set(id,i*resultStride); rowOffsets.set(row,i*resultStride);
  }
  const out=solveCoupled({bodies:inputs,contacts,step,tickId:key.stepId});
  check(out.ok && out.ticks===1 && !out.dropped,"unconverged island");
  const values=allocate(length*resultStride);
  for(const b of out.bodies) {
    if (b.id===anchor.id) continue;
    const k=offsets.get(b.id);
    values.set(b.position,k); values.set(b.velocity,k+3); values.set(b.rotation,k+6); values.set(b.angularVelocity,k+10);
  }
  for(const c of out.steps[0].contacts) {
    const k=rowOffsets.get(c.id);
    values[k+13]=c.normalImpulse; values.set(c.tangentImpulse,k+14);
  }
  for(const s of out.steps[0].islands) {
    const k=offsets.get(s.ids[0]);
    values[k+17]=s.iterations; values[k+18]=s.residual;
  }
  return {key,names,values};
}
export function mergePacked(lanes,results) {
  const anchor=lanes[0].anchor, bodies=[structuredClone(anchor)],contacts=[],islands=[];
  check(lanes.length===results.length,"missing lane");
  for (const [i,{key,names,values}] of results.entries()) {
    const lane=lanes[i];
    check(canonical(key)===canonical(lane.key) && names.length===lane.names.length &&
      names.every((x,k)=>x===lane.names[k]) && values instanceof Float64Array &&
      values.length===lane.length*resultStride && values.every(Number.isFinite),"invalid packed result");
    for (let j=0;j<lane.length;j++) {
      const k=j*resultStride,id=names[2*j],input=j*stride;
      const residual=values[k+18],iterations=values[k+17];
      check(Number.isSafeInteger(iterations) && iterations>0 && iterations<=48 && residual>=0 && residual<=1e-10 &&
        values[k+13]>=0,"invalid packed convergence");
      bodies.push({...motion(id,values,k),inverseMass:lane.data[input+13],inverseInertia:lane.data[input+14]});
      contacts.push({id:names[2*j+1],a:anchor.id,b:id,normalImpulse:values[k+13],tangentImpulse:triple(values,k+14)});
      islands.push({ids:[id],iterations,residuals:{contact:residual,translation:0,angular:0},residual,converged:true,offendingRowIds:[]});
    }
  }
  islands.sort((a,b)=>compare(a.ids[0],b.ids[0]));
  return {ok:true,ticks:1,dropped:0,remainder:0,bodies:bodies.sort(byId),
    steps:[{tickId:lanes[0].key.stepId,islands,contacts:contacts.sort(byId),joints:[]}]};
}
