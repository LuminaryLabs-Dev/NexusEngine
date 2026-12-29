import assert from "node:assert/strict";
import {createEngine} from "nexusengine";
import * as r from "nexusengine/domains/render";
import {createRenderBatchKit} from "nexusengine/domains/render/batch";
import {createMaterialDomain} from "nexusengine/domains/material";
import {createCameraExecutionDomain,buildCameraFrame} from "nexusengine/domains/camera";
const engine = createEngine({kits:[
  ...["Contracts","Lifecycle","Device","Surface","Resource","Buffer","Geometry","Texture","Shader","Pipeline"]
    .flatMap(key=>r["createRender"+key+"Domain"]()),
  ...createMaterialDomain(),...r.createRenderLightingDomain(),createRenderBatchKit(),...r.createRenderSceneDomain(),
  ...createCameraExecutionDomain({multiview:{initialRecord:{views:["L","R"]}}}),
  ...r.createRenderAnimationDomain(),...r.createRenderEffectsDomain(),...r.createRenderVisibilityDomain()
]});
const {n} = engine;
const manifests = [...r.RENDER_ANIMATION_KIT_MANIFESTS,...r.RENDER_EFFECTS_KIT_MANIFESTS,...r.RENDER_VISIBILITY_KIT_MANIFESTS];
assert.equal(manifests.length,27);
for (const manifest of manifests) {
  const entry = await import("nexusengine"+manifest.source.publicSubpath.slice(1));
  const api = n[manifest.apiName];
  engine.installKit(entry[manifest.source.exportName]());
  assert.equal(n[manifest.apiName],api);
  assert.ok(Object.isFrozen(api));
  for (const name of ["update","applyCommand","getSnapshot","loadSnapshot","reset"])
    assert.equal(name in api,false);
}

const identity = [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const move = d=>identity.map((x,i)=>i===12?d:x);
const pose = {time:1,visibleViews:["R"],positions:[1,2,3],targets:[{deltas:[0,2,0],weight:0.5}],
  world:[...move(3),...identity],inverseBind:[...move(-1),...identity],joints:[0,1,0,0],weights:[1,1,0,0]};
const animate = n.renderAnimationRenderState.evaluate;
assert.deepEqual([...animate(pose).positions],[2,3,3]);
assert.deepEqual(animate({time:2,visibleViews:[]}),{time:2,positions:null});
assert.deepEqual([...animate({...pose,time:3,world:[...move(5),...identity]}).positions],[3,3,3]);
assert.deepEqual(n.renderBlendRender.evaluate([0,2,4],[2,4,6],0.5),[1,3,5]);
assert.throws(()=>n.renderPoseUpload.evaluate([...identity.slice(0,15),0]));
assert.throws(()=>animate({...pose,joints:[0,2,0,0]}));
assert.deepEqual([...n.renderGpuAnimation.evaluate(identity,[0,0,0,0],[1,1,0,0]).weights],[0.5,0.5,0,0]);
assert.equal(n.renderSkeletalBuffer.evaluate(move(5),move(-1))[12],4);
assert.deepEqual(n.renderMorphRender.evaluate(pose.positions,pose.targets),[1,3,3]);
assert.deepEqual([...n.renderSkinningRender.evaluate(pose.positions,move(1),[0,0,0,0],pose.weights)],[2,2,3]);
assert.equal(n.renderAnimationCulling.evaluate([]).upload,false);

const eyes = buildCameraFrame(n);
const item = {id:"tree",center:[0,0,-3],radius:0.2,thresholds:[2,8],impostorAt:10};
const visible = n.renderVisibilityQuery.evaluate;
assert.deepEqual(visible(item,eyes),{visibleViews:["L","R"],lod:1,impostor:false});
const partial = [{...eyes[0],occludedIds:["tree"]},eyes[1]];
assert.deepEqual(visible(item,partial).visibleViews,["R"]);
assert.equal(n.renderOcclusionCulling.evaluate("tree",partial[0]),false);
const cache = n.renderVisibilityCache.evaluate(item,partial);
assert.deepEqual(n.renderVisibilityCache.evaluate(item,eyes,cache).result.visibleViews,["L","R"]);
assert.deepEqual(n.renderVisibilityCache.evaluate({...item,center:[0,0,3]},eyes,cache).result.visibleViews,[]);
assert.deepEqual(n.renderPortalCulling.evaluate("a",[{from:"a",to:"b",open:true},{from:"b",to:"a",open:true},
  {from:"b",to:"c",open:false}]),["a","b"]);
assert.equal(n.renderLayerCulling.evaluate(1,2),false);
assert.equal(n.renderDistanceCulling.evaluate(item,[0,0,0],2.8),true);
assert.equal(n.renderLodSelection.evaluate(3,[1,3]),2);
assert.equal(n.renderImpostorSelection.evaluate(3,3),true);
assert.throws(()=>n.renderLodSelection.evaluate(1,[2,2]));
assert.equal(n.renderFrustumCulling.evaluate({center:[2,0,0],radius:1},{view:identity,projection:identity}),true);
assert.equal(n.renderFrustumCulling.evaluate({center:[2.01,0,0],radius:1},{view:identity,projection:identity}),false);
assert.deepEqual(n.renderFrustumCulling.evaluateBoxes([
  {min:[1,-230,0],max:[2,80,1]}, {min:[2,-230,0],max:[3,80,1]}
], identity), [true,false]);
const black=[0,0,0], white=[1,1,1];
const particles = [{id:"p",position:black,velocity:[1,2,0],birth:0,lifetime:2}];
const samples = {
  particle:n.renderParticleRender.evaluate(particles,1,[0,-2,0]),
  trail:n.renderTrailRender.evaluate([black,[1,0,0]],[0,1,0]),
  decal:n.renderDecalRender.evaluate(black,white),
  billboard:n.renderBillboardRender.evaluate(black,identity,2,2),
  foliage:n.renderFoliageRender.evaluate(black,[1,0,0],Math.PI/2,0.5),
  volume:n.renderVolumetricRender.evaluate(Math.LN2,1),
  fog:n.renderFogRender.evaluate(white,black,Math.LN2,1),
  cloud:n.renderCloudRender.evaluate(black,[{color:white,extinction:Math.LN2,distance:1}]),
  water:n.renderWaterRender.evaluate(black,white,0),
  terrain:n.renderTerrainRender.evaluate({id:"flat",columns:2,rows:2,heights:[0,0,0,0]})
};
assert.deepEqual(samples.particle[0].position,[1,1,0]);
assert.equal(n.renderParticleRender.evaluate(particles,2).length,0);
assert.deepEqual(samples.trail.indices,[0,1,2,2,1,3]);
assert.deepEqual(samples.decal,[0.5,0.5]);
assert.deepEqual(samples.billboard[0],[-1,-1,0]);
assert.deepEqual(samples.foliage,[0.5,0,0]);
assert.equal(samples.volume,0.5);
assert.deepEqual(samples.fog,[0.5,0.5,0.5]);
assert.deepEqual(samples.cloud,samples.fog);
assert.deepEqual(samples.water,white);
assert.deepEqual(samples.terrain.normals.slice(0,3),[0,1,0]);
const effects = Object.entries(samples).map(([kind,data])=>({kind,data,id:kind}));
const graph = r.effectGraph({kind:"color",format:"rgba8",id:"color",width:32,height:32},effects);
let released=0;
const trace = await r.executeRenderGraph(graph,{
  allocate:()=>1,release:()=>released++,
  draw(pass,state) {
    assert.equal(state.depth.write,false);
    assert.deepEqual(pass.metadata.data,samples[pass.metadata.kind]);
    return pass.id;
  }
});
assert.deepEqual(trace,Object.keys(samples));
assert.equal(released,1);

assert.throws(()=>visible(item,[eyes[0],eyes[0]]));
assert.throws(()=>n.renderAnimationCulling.evaluate(["L","L"]));
assert.throws(()=>n.renderAnimationCulling.evaluate(Array(1)));
assert.throws(()=>n.renderTerrainRender.evaluate({id:"overflow",columns:2,rows:2,
  heights:[Number.MAX_VALUE,-Number.MAX_VALUE,0,0]}),/normal overflow/);
