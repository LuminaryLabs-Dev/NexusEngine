// Explicit workload qualification. No catalog writes or approvals.
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {openSync,closeSync,writeSync} from "node:fs";
import {performance} from "node:perf_hooks";
import {spatial as s,spatialDigest} from "nexusengine/domains/spatial";
import {spatialFactory,volcanicIsland} from "nexusengine/kits/simulation/spatial";
import {generateSpatialShader} from "../kits/render/graphics-language-kit/spatial/index.js";

const revision = process.env.SPATIAL_REVISION;
const output = process.env.SPATIAL_RECEIPTS;
const baseline = s.noise.perlin({seed:48271});
const reference = [baseline,s.noise.gradient(),s.noise.value(),s.noise.simplex(),s.noise.openSimplex(),s.noise.worley(),
  s.fractal.fbm({source:baseline}),s.distance.circle(),s.field.gradient({source:baseline}),s.distortion.twist({source:baseline})];
for (const e of reference) assert.deepEqual(e.sample(-0.3,0.5),s.restore(e.serialize()).sample(-0.3,0.5));
const bench = [];
for (const shape of [[256,256],[512,512],[1024,1024],[64,64,32]]) {
  const source = s.noise.perlin({dimensions:shape.length,seed:48271});
  const count = shape.reduce((a,b)=>a*b);
  const target = new Float64Array(count);
  const runs = [];
  for (let trial=0;trial<3;trial++) {
    const start = performance.now();
    const samples = s.sampling.grid(source,shape,{step:1/16,target});
    assert.equal(samples,target);
    runs.push(performance.now()-start);
    for (let k=0; k<count; k+=997) {
      let n = k;
      const p = shape.map(size=>{const x=(n%size)/16; n=Math.floor(n/size);return x;});
      assert.equal(samples[k],source.sample(p));
    }
  }
  const ms = runs.sort((a,b)=>a-b)[1];
  bench.push({shape,samplesPerSecond:Math.round(count*1000/ms),nsPerPoint:Math.round(ms*1e6/count),
    bytes:target.byteLength,resultAllocations:1,trials:3,depth:source.metadata.depth,cost:source.metadata.cost});
}
const adaptive = s.sampling.adaptive(baseline,{min:[-0.64,-0.33],max:[1.25,1.55],maxDepth:6});
const cacheHitRate = adaptive.hits/(adaptive.hits+adaptive.evaluations);
console.log(JSON.stringify({reference:reference.length,bench,cacheHitRate}));
const generator = spatialFactory(revision), audit = spatialFactory(revision);
const curated = [];
for (const noise of ["value","gradient","perlin","worley","cellular","perlin"]) {
  for (const fractal of ["fbm","billow","turbulence","ridged","hybrid"]) {
    const spec = {noise,fractal,dimensions:curated.length<15?2:3,frequency:1.125+curated.length/8,octaves:3};
    const record = await generator.manufacture(48271+curated.length,spec);
    assert.deepEqual(record,await audit.replay(record));
    for (const provider of ["glsl","hlsl","wgsl"]) assert(generateSpatialShader({expression:record.definition,provider}).module.moduleHash);
    curated.push(record.validation.hash);
  }
}
assert.equal(new Set(curated).size,30);
const flags = {};
const island = volcanicIsland();
for(let z=-72;z<=72;z+=2) for(let x=-72;x<=72;x+=2) {
  const a = island.sample(x,z), b = island.sample(x,z,a.height+2);
  for(const [key,value] of Object.entries({...a,smoke:b.smoke})) if(value===true) flags[key]=(flags[key]??0)+1;
}
for(const key of ["ocean","coast","basalt","lava","crystal","ash","cloud","smoke","cave"]) assert(flags[key]>0,key);
console.log(JSON.stringify({curated:curated.length,curatedDigest:spatialDigest(curated),island:flags}));
const file = output ? openSync(output,"wx") : null;
const hashes = new Set(),visual = new Set(),stream = createHash("sha256");
const started = performance.now();
const checkpoints = [];
try {
  for(let n=1;n<=10000;n++) {
    const record = await generator.manufacture(n);
    const receipt = await audit.replay(record);
    const e = s.restore(receipt.definition);
    const image = s.sampling.grid(e,[8,8],{origin:[0.31,-0.73],step:0.217});
    const signature = createHash("sha256").update(Uint8Array.from(image,x=>Math.round(127+100*Math.max(-1,Math.min(1,x))))).digest("hex");
    assert.equal(e.hash,record.validation.hash);
    assert(!hashes.has(e.hash),"duplicate definition "+n);
    hashes.add(e.hash);visual.add(signature);
    const line = JSON.stringify(record)+"\n";
    stream.update(line);
    if (file!==null) writeSync(file,line);
    if([100,1000,10000].includes(n)) {
      globalThis.gc?.();
      const metrics = {count:n,distinct:hashes.size,distinctQuantizedTiles:visual.size,seconds:+((performance.now()-started)/1000).toFixed(2),
        heap:process.memoryUsage().heapUsed,peakRssKiB:process.resourceUsage().maxRSS};
      checkpoints.push(metrics); console.log(JSON.stringify(metrics));
    }
  }
} finally { if(file!==null) closeSync(file); }
assert(visual.size>=9900);
assert(hashes.has((await generator.manufacture(1)).definition.hash));
console.log(JSON.stringify({recordsSha256:stream.digest("hex"),checkpoints}));
