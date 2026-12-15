import assert from "node:assert/strict";
import { createEngine } from "nexusengine";
import * as p from "nexusengine/domains/physics";
import * as r from "nexusengine/domains/render";
import { createRenderBatchKit } from "nexusengine/domains/render/batch";
import { createMaterialDomain } from "nexusengine/domains/material";
import { sampleTerrain } from "nexusengine/domains/world/terrain";
import { queryWaterSurface } from "nexusengine/domains/world/water-surface";

const engine = createEngine({kits:[
  ...["Contracts","World","Body","Shape","Material","Collider","Detection","Queries","Surfaces"]
    .flatMap(key=>p["createPhysics"+key+"Domain"]()),
  ...["Contracts","Lifecycle","Device","Surface","Resource","Buffer","Geometry","Texture","Shader","Pipeline"]
    .flatMap(key=>r["createRender"+key+"Domain"]()),
  ...createMaterialDomain(),...r.createRenderLightingDomain(),createRenderBatchKit(),
  ...r.createRenderFrameDomain(),...r.createRenderSceneDomain()
]});
const {n} = engine;
const manifests = [...p.PHYSICS_SURFACES_KIT_MANIFESTS,...r.RENDER_FRAME_KIT_MANIFESTS,...r.RENDER_SCENE_KIT_MANIFESTS];
assert.equal(manifests.length,32);
for (const manifest of manifests) {
  const entry = await import("nexusengine"+manifest.source.publicSubpath.slice(1));
  const api = n[manifest.apiName], before = api.getSnapshot();
  engine.installKit(entry[manifest.source.exportName]());
  assert.equal(n[manifest.apiName],api);
  assert.throws(()=>api.update({}));
  api.reset();
  api.loadSnapshot(before);
  assert.deepEqual(api.getSnapshot(),before);
}

const ground = [{id:"floor",shape:{type:"box",id:"box",halfExtents:[3,1,3]}}];
assert.equal(n.physicsGroundContact.evaluate(ground,[0,2,0],1).distance,1);
assert.equal(n.physicsSlopeContact.evaluate([1,1,0]).walkable,true);
assert.equal(n.physicsSlopeContact.evaluate([1,0,0]).walkable,false);
assert.equal(n.physicsSlopeContact.evaluate([1e-9,1,0],0).walkable,false);
assert.equal(n.physicsSlopeContact.evaluate([5e-13,1,0],0).walkable,true);
const terrain = sampleTerrain({},{x:0,z:0});
const support = n.physicsTerrainCollision.evaluate(terrain,terrain.height-0.25);
assert.equal(support.penetration,0.25);
const hf = {id:"hill",columns:2,rows:2,samples:[0,1,0,1]};
const heightAt = n.physicsHeightfieldCollision.evaluate;
assert.deepEqual(heightAt(hf,1,0.4),heightAt({...hf,samples:[1,2,1,2]},0,0.4));
assert.equal(heightAt(hf,1.1,0.4),null);
assert.throws(()=>heightAt({...hf,samples:[1]},0,0));
const mesh = {id:"slope",vertices:[[0,0,0],[1,1,0],[0,0,1],[1,1,1]],indices:[0,2,1,1,2,3]};
for (const x of [0,0.3,0.5,0.7,1]) {
  const hit = n.physicsMeshSurfaceContact.evaluate(mesh,[x,2,0.5]);
  assert.deepEqual(hit.normal,heightAt(hf,x,0.5).normal);
  assert.ok(Math.abs(hit.height-x)<1e-12);
}
const water = queryWaterSurface({zones:[{id:"a",x:0,y:0,radius:5,depth:4,drag:1,current:{x:1,y:0},hazards:[]}]},{x:0,z:0});
assert.deepEqual([-2,-1,0,1].map(y=>n.physicsWaterContact.evaluate(water,0,y,y+2).fraction),[1,0.5,0,0]);
const wet = n.physicsWaterContact.evaluate(water,0,-1,1);
assert.deepEqual(n.physicsSurfaceClassification.evaluate(support,wet),{support:support.walkable?"ground":"steep",water:"partial"});
assert.equal(n.physicsBuoyancyQuery.evaluate(1,wet.fraction)[1],4905);
const dragged = n.physicsDragResponse.evaluate([3,0,0],water,wet.fraction,1);
assert.ok(dragged[0]>1 && dragged[0]<3);

const request = {frameId:"one",sequence:1,passIds:["draw"]};
const frame = n.renderFrameRequest.evaluate(request);
const acquired = n.renderFrameContext.evaluate(frame);
assert.throws(()=>n.renderFrameSubmit.evaluate(acquired));
const recorded = n.renderFrameCommand.evaluate(acquired,{passId:"draw"});
const submitted = n.renderFrameSubmit.evaluate(recorded);
assert.throws(()=>n.renderFrameSubmit.evaluate(submitted));
assert.throws(()=>n.renderFramePresent.evaluate(submitted));
const lost = n.renderContextLoss.evaluate(submitted);
assert.equal(lost.commands,undefined);
const ready = n.renderFrameRecovery.evaluate(lost);
const next = n.renderFrameLifecycle.evaluate(ready,{type:"acquire",request:{...request,sequence:2}});
const second = n.renderFrameSubmit.evaluate(n.renderFrameCommand.evaluate(next,{passId:"draw"}));
assert.throws(()=>n.renderFrameFence.evaluate(second,submitted.fence));
const presented = n.renderFramePresent.evaluate(n.renderFrameFence.evaluate(second,second.fence));
assert.throws(()=>n.renderFramePresent.evaluate(presented));
assert.throws(()=>n.renderFrameContext.evaluate(frame,presented));
assert.equal(n.renderFrameTiming.evaluate(5,20),15);
assert.equal(n.renderFramePacing.evaluate(0,90),1000/90);
assert.equal(n.renderFrameBudget.evaluate(15,72).missed,1);

const item = {assetId:"tree",materialId:"leaves",depth:2,id:"a"};
const scene = n.renderSceneRenderState.evaluate([], {upsert:[item,{...item,id:"b"},
  {...item,id:"c",dynamic:true,depth:5},{...item,id:"d",transparent:true},
  {...item,id:"e",depth:8,transparent:true}]});
const ids = items=>items.map(x=>x.id);
assert.deepEqual(ids(n.renderTransparentSort.evaluate(scene)),["e","d"]);
assert.deepEqual(ids(n.renderOpaqueSort.evaluate(scene)),["a","b","c"]);
assert.equal(n.renderStaticBatch.evaluate(scene).length,4);
assert.equal(n.renderDynamicBatch.evaluate(scene).length,1);
assert.deepEqual(n.renderSceneLayer.evaluate(scene,"default"),scene);
const draws = n.renderSceneBatch.evaluate(scene);
assert.equal(draws.length,3);
assert.deepEqual(ids(draws.flatMap(d=>d.instances)),ids(n.renderSceneSort.evaluate(scene)));
const moved = n.renderSceneRenderState.evaluate(scene,{remove:["a"],upsert:[{...item,id:"b",position:[2,0,0]}]});
assert.deepEqual(n.renderSceneBatch.evaluate(moved)[0].instances[0].position,[2,0,0]);
assert.deepEqual(n.renderSceneBatch.evaluate(JSON.parse(JSON.stringify(scene))),draws);
assert.throws(()=>n.renderSceneInstance.evaluate({...item,depth:NaN}));
assert.throws(()=>n.renderInstanceBatch.evaluate([scene[0],scene[2]]));
assert.equal(n.renderOrder.evaluate(scene[0],scene[1]),-1);

let finish;
const events = [];
const host = r.createFrameSession({
  submit({fence}) {
    events.push("submit:"+fence.sequence);
    if (fence.generation) return fence;
    return new Promise(resolve=>{finish=()=>resolve(fence);});
  },
  present(frame) { events.push("present:"+frame.sequence); },
  recover(generation) { events.push("recover:"+generation); }
});
const commands = [{passId:"draw"}];
const pending = host.run(request,commands);
await assert.rejects(host.run(request,commands),/in flight/);
host.lose();
finish();
await assert.rejects(pending);
assert.equal(host.getState().phase,"lost");
await host.recover();
await host.run({...request,frameId:"two",sequence:2},commands);
assert.deepEqual(events,["submit:1","recover:1","submit:2","present:2"]);

const batches = n.renderBatch.instanceBatches;
batches.createBatch({id:"trees",capacity:2});
batches.replaceCell("trees","tile",[{id:"oak"}]);
batches.flush("trees");
batches.replaceCell("trees","tile",[{id:"ash"}]);
const beforeUpload = n.renderBatch.getSnapshot();
const expected = batches.flush("trees");
assert.deepEqual(expected.releasedInstanceIds,["oak"]);
assert.deepEqual(expected.changedRanges,[{start:0,count:1}]);
n.renderBatch.loadSnapshot(beforeUpload);
assert.deepEqual(batches.flush("trees"),expected);
const clean = batches.getSnapshot();
const legacy = structuredClone(beforeUpload.services.instanceBatches);
delete legacy.batches[0].dirty;
delete legacy.batches[0].releasedInstanceIds;
batches.loadSnapshot(legacy);
assert.deepEqual(batches.flush("trees"),expected);
assert.deepEqual(batches.getSnapshot(),clean);
const malformed = structuredClone(clean);
malformed.batches.push({...clean.batches[0],id:"second",revision:-1});
assert.throws(()=>batches.loadSnapshot(malformed));
assert.deepEqual(batches.getSnapshot(),clean);
assert.throws(()=>batches.reset({batches:[{id:"ok"},{id:""}]}));
assert.deepEqual(batches.getSnapshot(),clean);

// Repeated samples on either triangle and tile boundaries must match one-shot evaluation.
{
  const {prepareHeightfield}=await import("nexusengine/domains/physics/surfaces");
  const grid={type:"heightfield",id:"ridge",columns:3,rows:2,cellSize:[2,4],samples:[1,4,2,5,2,6]};
  const kit=engine.n.physicsHeightfieldCollision;
  const sample=kit.prepare(grid),direct=prepareHeightfield(grid);
  for(let i=0;i<=32;i++)for(let j=0;j<=32;j++){
    const args=[i/8,j/8,.7],expected=kit.evaluate(grid,...args);
    assert.deepEqual(sample(...args),expected);
    assert.deepEqual(direct(...args),expected);
  }
  grid.samples.fill(0);
  assert.equal(sample(4,4).height,6);
  assert.equal(sample(4.01,4),null);
  assert.throws(()=>sample(NaN,0));
  assert.throws(()=>kit.prepare({...grid,samples:[]}));
}

{
  const close = (a,b) => assert.ok(Math.abs(a-b)<=1e-10*Math.max(1,Math.abs(b)));
  const grid = {id:"fractional", columns:4,rows:4,cellSize:[0.1,0.1],
    samples:Array.from({length:16},(_,i)=>i%4+Math.floor(i/4))};
  const edge=3*0.1, outside=edge+2**-54;
  for (const at of [(x,z)=>heightAt(grid,x,z), n.physicsHeightfieldCollision.prepare(grid)]) {
    close(at(edge,0).height,3);
    close(at(0,edge).height,3);
    close(at(edge,edge).height,6);
    assert.equal(at(outside,edge),null);
    assert.equal(at(edge,outside),null);
    const adjacent={...grid,samples:grid.samples.map(x=>x+3)};
    close(at(edge,0.15).height,heightAt(adjacent,0,0.15).height);
  }
  const reversed={...mesh,indices:[1,2,0,3,2,1]};
  close(n.physicsMeshSurfaceContact.evaluate(reversed,[0.5,3,0.5]).height,0.5);
  const {evaluate:drag}=n.physicsDragResponse;
  for (const [coefficient,fraction,dt] of [[0,1,1],[1,0,1],[1,1,0]]) {
    const flow={current:{x:1e17,y:0},drag:coefficient};
    assert.deepEqual(drag([1,0,0],flow,fraction,dt),[1,0,0]);
    assert.throws(()=>drag([NaN,0,0],flow,fraction,dt));
  }
  const first=drag([3,0,0],water,0.5,0.5);
  close(dragged[0],1+2*Math.exp(-0.5));
  close(drag(first,water,0.5,0.5)[0],dragged[0]);
  for(const [kind,base] of [["air",null],["ground",{gap:0,walkable:true}],["steep",{gap:0,walkable:false}]])
    for(const [state,fraction] of [["dry",0],["partial",0.5],["submerged",1]]) {
      assert.deepEqual(n.physicsSurfaceClassification.evaluate(base,{fraction}),{support:kind,water:state});
      close(n.physicsBuoyancyQuery.evaluate(2,fraction,500,10)[1],10000*fraction);
    }
  for(const filter of [{},{exclude:["floor"]},{mask:{bits:2}},{includeSensors:true}])
    assert.deepEqual(n.physicsGroundContact.evaluate(ground,[0,2,0],1,filter),
      n.physicsGroundQuery.query(ground,{origin:[0,2,0],maxDistance:1,filter}));
}

{
  const layered={id:"two",vertices:[[0,0,0],[1,0,0],[0,0,1],[0,1,0],[1,1,0],[0,1,1]],indices:[0,1,2,3,5,4]};
  for (const y of [0.75,1.25])
    assert.equal(n.physicsMeshSurfaceContact.evaluate(layered,[0.2,y,0.2]).height,Math.floor(y));
  for (const offset of [-1e-8,0,1e-8])
    assert.equal(n.physicsSlopeContact.evaluate([1,1,0],Math.PI/4+offset).walkable,offset>=0);
  assert.throws(()=>n.physicsWaterContact.evaluate(water,0,1,1));
  assert.throws(()=>n.physicsBuoyancyQuery.evaluate(1,1.1));
}
