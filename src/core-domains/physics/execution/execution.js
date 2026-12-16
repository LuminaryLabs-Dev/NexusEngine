import { groups, moving, solveCoupled } from "../solver/mixed-step.js";
import { identity, index, compare, byId, canonical, detached, unique, frameKey, requireValue as check } from "../integration/integration-contracts.js";

export function orderCommands(commands,capacity=4096) {
  const accepted=new Map();
  index(capacity);
  for (const command of commands) {
    const id=identity(command.id);
    index(command.sequence);
    if (accepted.has(id)) check(canonical(accepted.get(id))===canonical(command),"conflicting command retry");
    else accepted.set(id,command);
    check(accepted.size<=capacity,"command overflow");
  }
  return detached([...accepted.values()].sort((a,b)=>a.sequence-b.sequence || byId(a,b)));
}
export function stageEvents(key,events) {
  const {worldId,epoch,stepId}=frameKey(key);
  const sorted=events.map(({id,type,...payload})=>({
    id:JSON.stringify([worldId,epoch,stepId,identity(type),identity(id)]),sourceId:id,type,stepId,...payload
  })).sort(byId);
  unique(sorted);
  return detached(sorted);
}

// Transitions have already passed pair uniqueness, phase and frame checks.
const eventKeys=new WeakMap();
export function publishEvents(key,changes,breaks) {
  const {worldId,epoch,stepId}=key;
  const prefix=JSON.stringify([worldId,epoch,stepId]).slice(0,-1)+",";
  const events=changes.map(({phase:type,sensor,manifold})=>{
    const sourceId=manifold.pair.key;
    let suffix=eventKeys.get(manifold.pair);
    if (!suffix) {
      suffix=","+JSON.stringify(sourceId)+"]";
      eventKeys.set(manifold.pair,suffix);
    }
    return Object.freeze({id:prefix+'"'+type+'"'+suffix,sourceId,type,stepId,sensor});
  });
  if (breaks.length) events.push(...stageEvents(key,breaks));
  return Object.freeze(events.sort(byId));
}

export function partitionIslands({bodies,contacts=[],joints=[]}) {
  const body=unique(bodies), edges=[];
  const edge=(a,b,item,group)=>{
    check(a!==b && body.has(a) && body.has(b),"unknown island endpoint");
    const left=body.get(a),right=body.get(b);
    check(moving(left) || moving(right), "static-only edge");
    edges.push({a:left,b:right,item,group});
  };
  unique(contacts);
  unique(joints,j=>identity((j.constraint??j).id));
  for (const c of contacts) if (!c.sensor) edge(c.a,c.b,c,"contacts");
  for (const j of joints) {
    const d=j.constraint??j;
    if (!j.constraint || j.status==="enabled") edge(d.bodyA,d.bodyB,j,"joints");
  }
  return groups([...bodies].sort(byId),edges).map(({ids,pairs})=>{
    const island={id:ids[0],ids,bodies:[],contacts:[],joints:[]};
    const all=new Set(ids);
    for (const {a,b,item,group} of pairs) {
      all.add(a.id); all.add(b.id);
      island[group].push(item);
    }
    island.bodies=[...all].sort().map(id=>body.get(id));
    island.contacts.sort(byId);
    island.joints.sort((a,b)=>byId(a.constraint??a,b.constraint??b));
    return island;
  }).sort(byId);
}

export function createJobs(frame,attempt,input) {
  const key={...frameKey(frame),attempt:index(attempt)};
  check((input.topology===undefined || input.topology===key.topology) &&
    (input.tickId===undefined || input.tickId===key.stepId),"stale job input");
  const {step,iterations=48,tolerance=1e-10}=input;
  check(step>0 && Number.isFinite(step),"invalid fixed step");
  return detached(partitionIslands(input).map(({id,ids,...data})=>({
    id,key,ids,input:{...data,step,tickId:key.stepId,iterations,tolerance}
  })));
}
export function scheduleJobs(jobs,count,capacity=16384) {
  check(index(count)>0 && count<=64 && jobs.length<=index(capacity),"invalid worker count or saturated queue");
  unique(jobs);
  const lanes=Array.from({length:Math.min(count,jobs.length)},()=>({cost:0,jobs:[]}));
  const cost=j=>j.ids.length+j.input.contacts.length+4*j.input.joints.length;
  for (const job of [...jobs].sort((a,b)=>cost(b)-cost(a) || byId(a,b))) {
    const lane=lanes.reduce((a,b)=>a.cost<=b.cost?a:b);
    lane.jobs.push(job);
    lane.cost+=cost(job);
  }
  return lanes.map(l=>l.jobs);
}

export function executeJobs(jobs) {
  return jobs.map(({id,key,ids,input})=>{
    check(input.tickId===key.stepId,"job clock mismatch");
    const solved=solveCoupled(input);
    check(solved.ok && solved.ticks===1 && !solved.dropped,"unconverged island");
    const moving=new Set(ids);
    return {id,key,bodies:solved.bodies.filter(b=>moving.has(b.id)),report:solved.steps[0]};
  });
}
export function mergeJobs(jobs,replies,staticBodies=[]) {
  const received=unique(replies), writable=new Set(), bodies=[...staticBodies];
  check(received.size===jobs.length,"missing or extra island result");
  const step={tickId:jobs[0]?.key.stepId,islands:[],contacts:[],joints:[]};
  for (const job of [...jobs].sort(byId)) {
    const reply=received.get(job.id);
    check(reply && canonical(reply.key)===canonical(job.key) &&
      canonical(job.key)===canonical(jobs[0].key),"stale job result");
    const {report}=reply;
    check(report.tickId===step.tickId && report.islands.length===1 && report.islands[0].converged &&
      canonical(report.islands[0].ids)===canonical(job.ids),"invalid island report");
    const ids=rows=>rows.map(row=>(row.constraint??row).id).sort();
    check(canonical(ids(report.contacts))===canonical(ids(job.input.contacts)) &&
      canonical(ids(report.joints))===canonical(ids(job.input.joints)),"missing reaction");
    check(canonical(ids(reply.bodies))===canonical(job.ids),"missing body result");
    for (const body of reply.bodies) {
      check(!writable.has(body.id),"duplicate writer");
      writable.add(body.id);
      bodies.push(body);
    }
    for (const group of ["contacts","joints","islands"]) step[group].push(...report[group]);
  }
  unique(bodies);
  step.contacts.sort(byId);
  step.joints.sort(byId);
  step.islands.sort((a,b)=>compare(a.ids[0],b.ids[0]));
  return detached({ok:true,steps:[step],bodies:bodies.sort(byId),ticks:1,dropped:0,remainder:0});
}
