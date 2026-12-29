import { validateAssetCacheProvider } from "nexusengine/domains/asset/registry";
import { createComputeGraphDescriptor,createComputeExecutionRequest,createComputeKernelDescriptor,validateComputeProvider } from "nexusengine/domains/compute";
import { frameBudget } from "nexusengine/domains/render/frame";
import { lightRecord,lightingBatches,sampleBatch,validLightRecord } from "./lightmaps.js";

// Only a trusted host supplies an executor. It must implement the same linear
// irradiance contract as the CPU path. No code is read from the document.
const kernel=createComputeKernelDescriptor({id:"lighting.bake",entryPoint:"lighting.bake"});
const graph=createComputeGraphDescriptor({id:"lighting",nodes:[{id:"bake",kernelId:kernel.id}]});
const costs=r=>r.rgb.length*4;
export function createLightCache(settings,defaultStore) {
  const {lighting:p,quality,lightingHost:host={}}=settings;
  const provider=host.provider&&validateComputeProvider(host.provider);
  const storage=p.cache&&(host.cache?validateAssetCacheProvider(host.cache):defaultStore);
  const saved=new Map((host.records??[]).map(r=>[r.key,r]));
  const cache=new Map(),pending=new Map(),wanted=new Set();
  let refresh=false,bytes=0,frame=0,lastTime,executing=0,loading=0,requestedBytes=0;
  const stats={completed:0,computedSamples:0,reused:0,bundled:0,restored:0,rejected:0,cancelled:0,
    evicted:0,limited:0,provider:0,fallback:0,storageFailures:0};
  function insert(job,r) {
    if(pending.get(job.key)!==job)return false;
    pending.delete(job.key);
    while(bytes+costs(r)>p.memoryBytes&&cache.size){
      const [key,old]=cache.entries().next().value;
      bytes-=costs(old);cache.delete(key);stats.evicted++;
    }
    cache.set(job.key,r);bytes+=costs(r);refresh=true;
    return true;
  }
  function publish(job,values){
    const r=lightRecord(job.key,values);
    if(!validLightRecord(r,job.key,job.count))throw TypeError("Invalid lighting response");
    if(!insert(job,r))return;
    stats.completed++;stats.computedSamples+=job.count;
    if(storage)Promise.resolve().then(()=>storage.put(job.key,r)).catch(()=>stats.storageFailures++);
  }
  function request(region,layout,priority=0){
    const {key}=region,count=region.probe?1:(layout.pixels?.length??layout.samples.length);
    if(!wanted.has(key)){
      if(requestedBytes+count*24>p.memoryBytes){stats.limited++;return;}
      requestedBytes+=count*24;wanted.add(key);
    }
    const record=cache.get(key);
    if(record){
      cache.delete(key);cache.set(key,record);
      stats.reused++;
      return record;
    }
    const current=pending.get(key);
    if(current){current.priority=Math.min(priority,current.priority);return;}
    const job={key,count,priority,region,layout,stage:storage?"read":"start"};
    pending.set(key,job);
    if(region.limited)stats.limited++;
    const bundled=saved.get(key);
    if(bundled){
      if(validLightRecord(bundled,key,count)){
        insert(job,bundled);stats.bundled++;return bundled;
      }
      saved.delete(key);stats.rejected++;
    }
  }
  async function read(job){
    loading++;job.stage="waiting";
    let timeout;
    try{
      const r=await Promise.race([storage.get(job.key),new Promise(resolve=>{timeout=setTimeout(resolve,2000);})]);
      if(validLightRecord(r,job.key,job.count)){
        if(insert(job,r))stats.restored++;
        return;
      }
      if(r)stats.rejected++;
    }catch{stats.storageFailures++;}
    finally{clearTimeout(timeout);loading--;}
    job.stage="start";
  }
  async function execute(job,input){
    executing++;job.stage="waiting";let timeout;
    try{
      const request=createComputeExecutionRequest({graph,kernels:{[kernel.id]:kernel},input,executionOrder:graph.executionOrder});
      const result=await Promise.race([provider.executeGraph(request,{signal:job.signal.signal}),
        new Promise((_,reject)=>{
          job.signal.signal.addEventListener("abort",()=>reject(Error("Lighting dispatch cancelled")),{once:true});
          timeout=setTimeout(()=>job.signal.abort(),5000);
        })]);
      if(result?.graphId!==graph.id||result.status!=="completed"||result.outputs?.bake?.length!==job.count)
        throw Error("Failed lighting dispatch");
      if(pending.get(job.key)===job){publish(job,result.outputs.bake);stats.provider++;}
    }catch{
      if(pending.get(job.key)===job){stats.fallback++;job.stage="cpu";}
    }finally{clearTimeout(timeout);executing--;}
  }
  function work(now,full=true){
    frame++;
    for(const [key,job] of pending){
      if(!wanted.has(key)){pending.delete(key);job.signal?.abort();stats.cancelled++;}
    }
    wanted.clear();requestedBytes=0;
    const missed=lastTime!==undefined&&frameBudget(Math.max(0,now-lastTime),quality.targetFps).missed;
    lastTime=now;
    if(!pending.size||frame%p.interval)return;
    const scale=quality.adaptive&&(!full||missed) ? .5 : 1;
    const deadline=performance.now()+p.budgetMs*scale;
    let total=Math.max(1,Math.floor(p.samplesPerFrame*scale));
    const batch=Math.min(full?8:4,total);
    for(const job of [...pending.values()].sort((a,b)=>a.priority-b.priority)){
      if(job.stage==="read"){
        if(loading<4)void read(job);
        continue;
      }
      if(job.stage==="waiting")continue;
      if(!p.budgetMs||performance.now()>=deadline||total<=0)break;
      if(!job.steps){
        if(provider&&job.stage==="start"&&executing)continue;
        const input=sampleBatch(job.region,job.layout);
        if(provider&&job.stage==="start"){
          job.signal=new AbortController();
          void execute(job,input);
          continue;
        }
        job.batch=batch;
        job.steps=lightingBatches(input,batch);
      }
      while(total>0&&performance.now()<deadline){
        const result=job.steps.next();total-=job.batch;
        if(result.done){publish(job,result.value);break;}
      }
    }
  }
  return {request,work,begin(){refresh=false;},
    inspect:()=>({...stats,bytes,refresh,records:cache.size,pending:pending.size}),
    reset(){for(const job of pending.values())job.signal?.abort();
      pending.clear();wanted.clear();requestedBytes=0;cache.clear();refresh=false;lastTime=undefined;bytes=0;}
  };
}
