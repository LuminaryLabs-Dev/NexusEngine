// Measure the entire request through successful publication. No sampling
// inside the solver and no correction of the wall clock for worker overhead.
import assert from "node:assert/strict";
import {cpus} from "node:os";
import {host,boot,p} from "./core-physics-qualification-host.mjs";
import {workerFactory} from "./core-physics-execution-transport.mjs";
const full=process.argv.includes("--benchmark"),long=process.argv.includes("--stability");
const step=1/120,seed=33421;
const filter=(key,values)=>process.env[key]?process.env[key].split(",").map(Number):values;
console.log(JSON.stringify({cpu:cpus()[0].model,platform:process.platform,node:process.version,flags:process.execArgv,seed,step}));
async function scene(size,count,project) {
  const e=host(),n=boot(e),r=n.physicsBodyRegistry;
  const snapshot=r.getSnapshot(),random=p.islandRandom(seed,"bench");
  const original=new Map();
  for(let i=0;i<size;i++) {
    const id="b"+i, x=i+random.next();
    original.set(id,x);
    snapshot.bodies[id]={revision:1,body:{identity:{id},pose:{position:[x,.5,0]},velocity:{linear:[.25,0,0]}}};
  }
  snapshot.bodies.floor={revision:1,body:{identity:{id:"floor"},type:{kind:"static"}}};
  snapshot.bodyRevision=1;
  snapshot.order=Object.keys(snapshot.bodies).sort();
  snapshot.generations=Object.fromEntries(snapshot.order.map(id=>[id,1]));
  r.loadSnapshot(snapshot);
  const pool=count?p.createPhysicsPool({count,workerFactory:workerFactory()}):null;
  const profiler=n.physicsPerformance.createProfiler(1200);
  const pipeline=p.createPhysicsPipeline(e,{worldId:"timing",project,projectAll:project,pool,profiler,
    contacts:bodies=>bodies.filter(b=>b.id!=="floor" && b.position[1]<=.5+1e-10).map(b=>({
      id:"support-"+b.id,a:"floor",b:b.id,normal:[0,1,0],point:[b.position[0],0,0]
    }))});
  const raw=[],blocks=[];
  let streamed=0;
  if (long) n.physicsMaterial.defineMaterial({operationId:"land",material:{id:"land"}});
  function streamCell() {
    const bridge=n.physicsTerrainColliderSync;
    const generation=++streamed;
    const source=n.terrain.prepareCell({operationId:"prepare-"+generation,x:generation%2,z:0}).result;
    const plan=bridge.activateTerrain(e,bridge.terrainPlan(source,generation),generation,"land");
    const sample=bridge.prepareTerrain([plan]);
    const foot=[plan.position[0]+1,3,plan.position[2]+1];
    assert.equal(sample(foot).gap,0);
    bridge.releaseTerrain(e,plan);
    n.terrain.releaseCell({operationId:"release-"+generation,cellId:plan.id});
    assert.throws(()=>sample(foot),/expired/);
    pipeline.rebind();
  }
  let ticks=0;
  try {
    for(let k=-1;k<(long?1:full?5:1);k++) {
      const heapStart=process.memoryUsage().heapUsed,samples=[],length=long?(k<0?0:120000):full?(k<0?300:1200):4;
      for(let i=0;i<length;i++) {
        if (long && i%1000===0) {
          assert(!pool?.busy);
          pool?.reset();
          streamCell();
        }
        const start=performance.now();
        const output=pool?await pipeline.stepAsync():pipeline.step();
        const end=performance.now();
        assert.equal(output.receipt.stepId,ticks++);
        assert.equal(output.contacts,size);
        assert.equal(output.events.length,size);
        if (i%100===0) {
          assert.equal(new Set(output.events.map(e=>e.id)).size,size);
          assert(output.events.every(e=>e.type===(ticks===1?"enter":"stay")));
          for(const b of r.listMotion()) if (original.has(b.id)) {
            assert(Math.abs(b.position[0]-original.get(b.id)-ticks*.25*step)<1e-7);
            assert(Math.abs(b.position[1]-.5)<1e-10);
          }
        }
        if(k>=0) samples.push(end-start);
      }
      if(k<0) continue;
      raw.push(...samples);
      blocks.push(p.summarizeSamples(samples));
      const trace=pool?.trace()??[];
      const components=profiler.read().samples;
      assert.equal(components.at(-1).allocations.updates,size);
      assert.equal(components.at(-1).allocations.transforms,project?size:0);
      if (size>=8 && count) for (const lane of trace) {
        assert(lane.allocationMs>=0 && lane.bytes>0 && lane.responseBytes>0);
      }
      console.log(JSON.stringify({size,count,project,block:k,stats:blocks.at(-1),trace,rss:process.memoryUsage().rss,
        heapDelta:process.memoryUsage().heapUsed-heapStart,components,raw:samples}));
    }
    const result={size,count,project,ticks,streamed,blocks,...p.summarizeSamples(raw),workers:count,
      digest:p.stateHash({bodies:r.listMotion(),output:pipeline.latest()})};
    console.log(JSON.stringify(result));
    return result;
  } finally {pool?.dispose();}
}
const results=[];
for (const size of filter("PHYSICS_SIZES",long?[4]:[32,128,512])) {
  const digests=new Set();
  for (const count of filter("PHYSICS_WORKERS",long?[2]:[0,1,2,4])) for(const project of filter("PHYSICS_PROJECT",long?[1]:[0,1])) {
    const result=await scene(size,count,!!project);
    results.push(result);digests.add(result.digest);
  }
  assert.equal(digests.size,1,"parallel or projection divergence");
}
if(full) assert(results.every(r=>r.p95<=8.33),"integrated tick p95 exceeded 8.33 ms");
