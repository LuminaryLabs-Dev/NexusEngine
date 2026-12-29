import assert from "node:assert/strict";
import { createEngine } from "nexusengine";
import * as r from "nexusengine/domains/render";
import { nativeReactions } from "nexusengine/domains/physics/provider";

const names=["Bridge","Postprocess","Capture","Provider","Xr","Diagnostics"];
const {n}=createEngine({kits:[...["Contracts","Lifecycle","Device","Surface","Resource","Buffer","Geometry"].flatMap(name=>r["createRender"+name+"Domain"]()),
  ...names.flatMap(name=>r["createRender"+name+"Domain"]())]});
for(const name of names) {
  for(const m of r["RENDER_"+name.toUpperCase()+"_KIT_MANIFESTS"]) {
    const entry=await import("nexusengine"+m.source.publicSubpath.slice(1));
    assert.equal(entry[m.source.exportName]().id,m.id);
    const api=n[m.apiName];
    assert.equal(typeof api.evaluate,"function");
    assert.ok(Object.isFrozen(api));
  for (const name of ["update","applyCommand","getSnapshot","loadSnapshot","reset"])
    assert.equal(name in api,false);
  }
}
const matrix=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const view={id:"left",projection:matrix,view:matrix,viewport:[0,0,16,16],layer:0};
const objects=[{id:"pilot",pose:{position:[1,2,3],rotation:[0,0,0,1]}}];
const input={objects,views:[view],stepId:4,sequence:1};
const submission=r.presentationRenderBridge(input);
assert.deepEqual(submission,r.presentationRenderBridge(input));
objects[0].pose.position[1]=9;
assert.equal(submission.commands[0].objects[0].position[1],2);
const shown=r.presentSubmission(submission,submission.fence);
assert.throws(()=>r.presentationRenderBridge(input,shown));
assert.throws(()=>r.presentSubmission(submission,{...submission.fence,generation:4}));
assert.throws(()=>r.objectRenderBridge([...objects,...objects]));
assert.equal(r.renderFrameProof(submission,shown,[{id:"scene",draws:1,triangles:2}]).triangles,2);
assert.equal(r.worldRenderBridge({id:"w",origin:[1,1,1],objects}).objects[0].position[0],0);
assert.equal(r.animationRenderBridge(objects,objects,.5)[0].position[1],9);
const heights=[0,0,0,1];
const terrain=n.renderTerrainGeometry.build({id:"ground",columns:2,rows:2,heights});
assert.deepEqual(r.terrainRenderBridge({width:2,height:2,heights,spacing:1}),
  {positions:terrain.positions,indices:terrain.indices});
assert.equal(r.waterRenderBridge({height:1,camera:[0,3,0]}).reflectionPosition[1],-1);
assert.deepEqual(r.skyRenderBridge({direction:[0,2,0],color:[1,1,1]}).direction,[0,1,0]);
assert.deepEqual(r.lightingRenderBridge([{id:"sun",color:[1,1,1],intensity:2}])[0].radiance,[2,2,2]);
assert.throws(()=>r.assetRenderBridge([],["absent"]));
const image={width:2,height:1,data:[0,1,2,255,4,5,6,255]};
assert.deepEqual(r.screenshot(image,{x:1,width:1}).data,[4,5,6,255]);
assert.equal(r.captureIntegrity(image).bytes,8);
assert.throws(()=>r.renderFrameProof(submission,{...shown,frameId:"other"},[{id:"scene",draws:1,triangles:2}]));
for(const wrong of [{viewId:"right"},{frameId:"old"},{sequence:99}])
  assert.throws(()=>r.renderCapture(submission.frame,{...image,...wrong},"left"));
assert.deepEqual(r.temporalUpscale({width:1,height:1,data:[0,0,0,0]},image,0).data,Array(8).fill(0));
assert.equal(r.multiViewCapture(submission.frame,[{...image,viewId:"left"}]).length,1);
assert.throws(()=>r.videoFrame(image,1,r.videoFrame(image,2)));
assert.throws(()=>r.postprocessGraph([{id:"a",inputs:["a"]}]));
assert.equal(r.postprocessGraph([{id:"b",inputs:["a"]},{id:"a"}])[0].id,"a");
for(const output of [r.colorGrade(image,[1,1,1]),r.toneMap(image),r.bloom(image),r.antiAliasing(image),
  r.ambientOcclusion(image,[1,2]),r.screenSpaceReflection(image,[1,2],[1,0,1,0,0,0]),
  r.temporalUpscale(image,image),r.postprocessDebug(image,0),r.depthOfField(image,[1,2],1,2),
  r.motionBlur(image,[1,0,0,0])]) {
  assert.equal(output.data.length,8);
  assert.equal(output.data[3],255);
  assert.ok(output.data.every(Number.isFinite));
}
const device=r.xrRenderDevice({id:"h",views:1,formats:["rgba"]},"rgba");
const images=r.xrSwapchain(r.xrSwapchain(["available"],"acquire",0),"wait",0);
assert.equal(r.xrCompositor(device,[view],images,0,10).views.length,1);
assert.throws(()=>r.xrSwapchain(images,"acquire",0));
assert.equal(r.xrFrameTiming(1,3,1).lead,2);
const right={...view,id:"right",viewport:[8,0,16,16]};
assert.throws(()=>r.xrMultiview([view,right],{views:2}));
assert.equal(r.xrMultiview([view,{...right,layer:1}],{views:2}).length,2);
assert.deepEqual(r.xrFoveation([0,0],2,[[1,0]]),[.5]);
assert.throws(()=>r.renderProviderRegistry([{}]));
const entries=["a","b"].map(id=>({id,valid:true,version:"1",capabilities:{rgba:true}}));
assert.equal(r.renderProviderFallback(entries,entries[0],{required:["rgba"],version:"1"}).id,"b");
assert.throws(()=>r.renderProviderSelection(entries,{version:""}));
const status=r.renderProviderHealth(entries[0],"lost");
assert.equal(r.renderDeviceReport(entries[0],status).ready,false);
assert.equal(r.renderProviderSelection(entries,{health:[status]}).id,"b");
assert.deepEqual(r.renderCapabilityReport(entries[0],["xr"]).missing,["xr"]);
assert.equal(r.renderMemoryReport([{id:"a",bytes:20}],17).over,3);
assert.deepEqual(r.renderResourceReport([],["a"]).missing,["a"]);
assert.equal(r.renderPerformance([2,8,9],8).withinBudget,false);
assert.equal(r.renderGpuTiming({available:true,disjoint:true}),null);
assert.equal(r.renderDebugDraw([{min:[0,0,0],max:[1,1,1]}]).length,12);
assert.equal(r.renderShaderReport([{id:"a",compiled:false}]).ok,false);
assert.equal(r.renderErrorReport([{code:"lost"}]).lost,1);
// Synthetic unit input exercises the conversion only, never native evidence.
const profile={providerId:"p",version:"1",native:["motor"],fixedDelta:1/120,breakMeasurement:"native-joint-impulse"};
const links=[{constraint:{id:"joint",type:"motor"},status:"enabled",revision:1}];
const frame={providerId:"p",version:"1",stepId:0,deltaSeconds:1/120,
  impulses:[{id:"joint",revision:1,tickId:0,linear:[0,3,4],angular:[1,0,0]}]};
assert.equal(nativeReactions(profile,links,frame)[0].force,600);
assert.throws(()=>nativeReactions(profile,links,{...frame,stepId:1}));
assert.throws(()=>nativeReactions(profile,links,{...frame,impulses:[]}));

assert.throws(()=>r.renderReadback({...image,flipY:"false"}));
assert.throws(()=>r.skyRenderBridge({direction:[Number.MAX_VALUE,Number.MAX_VALUE,0],color:[1,1,1]}));
assert.throws(()=>r.frameRequest({...submission.frame,viewIds:["left","left"]}));
assert.throws(()=>r.renderFrameProof({...submission,commands:[]},shown,[]));
assert.equal(r.renderProviderSelection(entries,{health:[{...status,ready:true}]}).id,"b");
