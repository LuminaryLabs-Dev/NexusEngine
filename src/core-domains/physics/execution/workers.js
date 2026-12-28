import { allocationTime, packIndependent, solvePacked, mergePacked } from "./packed.js";
import { createWorkerComputeProvider } from "../../compute/host/execution/cpu/javascript/index.js";
import { createJobs, scheduleJobs, mergeJobs, executeJobs } from "./execution.js";
import { moving, solveCoupled } from "../solver/mixed-step.js";
import { index, finite, requireValue as check } from "../integration/integration-contracts.js";

// Use with a host-owned Worker message port. Core has no Node or DOM dependency.
export function answerPhysicsJob(message,workerId,now=()=>performance.timeOrigin+performance.now()) {
  const {requestId,request,type}=message;
  try {
    check(type==="nexus-compute-execute","unknown worker request");
    const start=now(), replies=request.packed?solvePacked(request):executeJobs(request);
    return {requestId,result:{replies,workerId,start,end:now(),allocationMs:request.packed?allocationTime(replies.values):0}};
  } catch (error) {
    return {requestId,error:error.message};
  }
}
export function createPhysicsPool({count,workerFactory,timeoutMs=30000,capacity=16384}) {
  check(index(count)>0 && count<=64 && finite(timeoutMs)>0 && typeof workerFactory==="function","invalid worker configuration");
  let generation=0, busy=false, disposed=false, trace=[];
  const workers=Array.from({length:count},(_,i)=>createWorkerComputeProvider({
    id:"physics-"+i,workerFactory:()=>workerFactory(i),timeoutMs
  }));
  function reset() {
    generation++;
    for (const provider of workers) {provider.reset();provider.dispose();}
    busy=false; trace=[];
  }
  return Object.freeze({
    get busy(){return busy;},
    trace:()=>structuredClone(trace),
    reset,
    dispose() {
      disposed=true; reset();
      for (const worker of workers) worker.dispose();
    },
    async dispatch(key,attempt,input,{signal}={}) {
      signal?.throwIfAborted();
      check(!disposed && !busy,"worker pool unavailable");
      const now=()=>performance.timeOrigin+performance.now();
      const queued=now();
      check((input.topology===undefined || input.topology===key.topology) &&
        (input.tickId===undefined || input.tickId===key.stepId),"stale job input");
      const packed=packIndependent(key,attempt,input,count,capacity);
      const jobs=packed?null:createJobs(key,attempt,input);
      trace=[];
      if (!packed && jobs.length<2) return solveCoupled({...input,tickId:key.stepId});
      const lanes=packed??scheduleJobs(jobs,count,capacity);
      const token=++generation;
      busy=true;
      try {
        const results=await Promise.all(lanes.map(async(lane,i)=>{
          const sent=now(),result=await workers[i].executeGraph(lane,{signal});
          return {...result,sent,received:now()};
        }));
        signal?.throwIfAborted();
        check(token===generation,"abandoned dispatch");
        const result=packed?mergePacked(lanes,results.map(r=>r.replies)):mergeJobs(jobs,results.flatMap(r=>r.replies),input.bodies.filter(b=>!moving(b)));
        trace=results.map(({workerId,start,end,sent,received,replies,allocationMs},i)=>({workerId,start,end,jobs:lanes[i].length,
          allocationMs:packed?allocationTime(lanes[i].data)+(allocationMs??0):null,
          responseBytes:packed?replies.values.byteLength:null,
          queue:sent-queued,outbound:start-sent,inbound:received-end,bytes:lanes[i].data?.byteLength??null}));
        return result;
      } catch(error) {
        if (token===generation) reset();
        throw error;
      } finally {
        if (token===generation) busy=false;
      }
    }
  });
}
