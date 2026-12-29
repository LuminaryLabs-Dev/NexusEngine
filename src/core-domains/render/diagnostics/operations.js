import { check, count, scalar, id, vector, distinct, copy } from "../execution-values.js";
import { renderProviderCapability } from "../provider/operations.js";

export function renderCapabilityReport(entry,required) {
  return {id:id(entry.id),missing:distinct(required).filter(k=>!renderProviderCapability(entry,[k]))};
}
export function renderDeviceReport(entry,health) {
  check(entry.id===health.id && entry.version===health.version,"Wrong provider");
  return {id:id(entry.id),version:id(entry.version),ready:health.status==="ready",capabilities:copy(entry.capabilities)};
}
export function renderMemoryReport(resources,budget) {
  distinct(resources.map(r=>r.id));
  const bytes=resources.reduce((total,r)=>count(total+count(r.bytes)),0);
  return {bytes,budget:count(budget),over:Math.max(0,bytes-budget)};
}
export function renderResourceReport(resources,liveIds) {
  const ids=distinct(resources.map(r=>r.id)),live=new Set(distinct(liveIds));
  return {unreferenced:ids.filter(k=>!live.has(k)),missing:liveIds.filter(k=>!ids.includes(k))};
}
export function renderPassReport(passes) {
  distinct(passes.map(p=>p.id));
  return passes.reduce((totals,p)=>({draws:count(totals.draws+count(p.draws)),
    triangles:count(totals.triangles+count(p.triangles))}),{draws:0,triangles:0});
}
export function renderFrameProof(submission,state,passes) {
  check(submission.phase==="submitted" && state.phase==="presented" &&
    state.frameId===submission.frame.frameId && state.sequence===submission.sequence &&
    state.generation===submission.generation && submission.frame.sequence===state.sequence &&
    passes.length===submission.frame.passIds.length && passes.length===submission.commands.length &&
    passes.every((p,i)=>p.id===submission.frame.passIds[i] && p.id===submission.commands[i].passId),"Frame mismatch");
  return {frameId:id(submission.frame.frameId),sequence:count(state.sequence),...renderPassReport(passes)};
}
export function renderShaderReport(stages) {
  distinct(stages.map(s=>s.id));
  const failed=stages.filter(s=>s.compiled!==true).map(s=>({id:s.id,log:String(s.log??"")}));
  return {failed,ok:stages.length>0 && !failed.length};
}
export function renderPerformance(samples,budget) {
  count(samples.length,1);
  const ordered=Array.from(samples,x=>scalar(x,0)).sort((a,b)=>a-b);
  const p95=ordered[Math.ceil(ordered.length*.95)-1];
  return {count:ordered.length,p95,max:ordered.at(-1),withinBudget:p95<=scalar(budget,0)};
}
export function renderGpuTiming({available,disjoint,nanoseconds}) {
  return available===true && disjoint===false ? scalar(nanoseconds,0)/1e6 : null;
}
export function renderErrorReport(events) {
  const totals=new Map();
  for(const {code} of events) totals.set(id(code),(totals.get(code)??0)+1);
  return Object.fromEntries(totals);
}
export function renderDebugDraw(boxes) {
  const lines=[];
  for(const box of boxes) {
    const lo=vector(box.min,3),hi=vector(box.max,3);
    check(lo.every((v,i)=>v<=hi[i]),"Invalid bounds");
    const corner=mask=>lo.map((v,i)=>mask&(1<<i)?hi[i]:v);
    for(let mask=0;mask<8;mask++) for(const bit of [1,2,4])
      if(!(mask&bit))lines.push([corner(mask),corner(mask|bit)]);
  }
  return lines;
}
