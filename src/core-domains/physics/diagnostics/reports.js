import { identity, index, finite, unique, detached, byId, requireValue as check } from "../integration/integration-contracts.js";

function limit(n) {
  check(index(n)>0 && n<=65536,"invalid diagnostics capacity");
  return n;
}
export function bodyReport(registry,capacity=128,{kind,status}={}) {
  const rows=registry.listMotion().filter(b=>(!kind || b.kind===kind) && (!status || b.status===status)), counts={dynamic:0,kinematic:0,static:0,sleeping:0,active:0};
  for (const b of rows) {
    counts[b.kind]++;
    if (b.sleeping) counts.sleeping++;
    if (b.status==="active") counts.active++;
  }
  return detached({total:rows.length,counts,bodies:rows.sort(byId).slice(0,limit(capacity))});
}
export function contactReport(manifolds,events=[],capacity=128) {
  unique(manifolds,m=>identity(m.pair.key));
  const sensors=manifolds.filter(m=>m.sensor).length;
  const phases={enter:0,stay:0,exit:0};
  for (const event of events) {
    const phase=event.phase??event.type?.split('.').at(-1);
    if (Object.hasOwn(phases,phase)) phases[phase]++;
  }
  return detached({total:manifolds.length,sensors,solid:manifolds.length-sensors,phases,
    pairs:manifolds.map(m=>m.pair.key).sort().slice(0,limit(capacity))});
}
export function capabilityReport(profile,requested,capacity=128) {
  const result={core:[],native:[],projected:[],unavailable:[]};
  for (const kind of [...new Set(requested)].sort().slice(0,limit(capacity))) {
    const group=(profile.native.includes(kind) || profile.shapes?.includes(kind) || profile.queries?.includes(kind))?(profile.breakMeasurement?.startsWith("core-")?"core":"native"):
      profile.projected.includes(kind)?"projected":"unavailable";
    result[group].push(identity(kind));
  }
  return detached(result);
}
export function queryReport(results,capacity=128) {
  const counts={hit:0,miss:0,unsupported:0,error:0};
  const rows=results.map(({id,hits,status,durationMs=0})=>{
    const outcome=status==="unsupported" || status==="error"?status:
      Array.isArray(hits)?(hits.length?"hit":"miss"):"error";
    counts[outcome]++;
    check(finite(durationMs)>=0,"invalid query duration");
    return {id:identity(id),outcome,count:hits?.length??0,durationMs};
  });
  return detached({counts,rows:rows.slice(0,limit(capacity))});
}
export function stepReport(completed,failure=null) {
  const latest=completed?.receipt??null;
  return detached({latest,solver:completed?.solver??null,failure,status:failure?(failure.fatal?"suspended":failure.phase==="commit"?"rolled-back":"rejected"):
    latest?"committed":"idle"});
}
export function debugDescriptors(registry,{capacity=128,visible=true,proxies=[],constraints=[]}={}) {
  if (!visible) return Object.freeze([]);
  const result=bodyReport(registry,capacity).bodies.map(({id,position,rotation,velocity})=>
    ({id:"physics:"+id,kind:"axes",position,rotation,velocity}));
  for (const proxy of proxies) {
    if (result.length>=capacity) break;
    result.push({id:"bounds:"+identity(proxy.id),kind:"bounds",bounds:proxy.bounds});
  }
  for (const row of constraints) {
    if (result.length>=capacity) break;
    const {id,bodyA,bodyB,frames}=row.constraint??row;
    result.push({id:"joint:"+identity(id),kind:"joint",bodyA,bodyB,frames});
  }
  return detached(result);
}
export function createErrorReport(capacity=64) {
  const rows=[]; limit(capacity);
  let total=0,fatal=0;
  return Object.freeze({
    add(row) {
      rows.push(detached(row));
      total++; if (row.fatal) fatal++;
      if (rows.length>capacity) rows.shift();
    },
    read:()=>detached({total,fatal,recoverable:total-fatal,recent:rows})
  });
}
export function summarizeSamples(values) {
  const ordered=values.map(finite).sort((a,b)=>a-b);
  check(ordered.length && ordered[0]>=0,"invalid timing samples");
  const percentile=q=>ordered[Math.ceil(q*ordered.length)-1];
  return Object.freeze({count:ordered.length,p50:percentile(.5),p95:percentile(.95),p99:percentile(.99)});
}
export function createProfiler(capacity=1200) {
  const data=new Array(limit(capacity));
  let count=0;
  return Object.freeze({
    record(sample) {
      check(finite(sample.total)>=0,"invalid tick duration");
      data[count%capacity]=detached(sample);
      count++;
    },
    read() {
      const samples=count>capacity?data.slice(count%capacity).concat(data.slice(0,count%capacity)):data.slice(0,count);
      return detached({count,samples,summary:count?summarizeSamples(samples.map(s=>s.total)):null});
    }
  });
}
