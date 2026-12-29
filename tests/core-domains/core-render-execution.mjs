import assert from "node:assert/strict";
import { createEngine } from "nexusengine";
import * as r from "nexusengine/domains/render";
import { createMaterialDomain } from "nexusengine/domains/material";
import { createLightingDescriptor } from "nexusengine/domains/lighting";

import { resolveRenderProfile, displayColor } from "nexusengine/domains/render/pipeline/quality";
import { frameSceneCamera, describeSceneCamera } from "nexusengine/domains/camera";
import { resolveAuthoringSurface } from "nexusengine/domains/authoring/material";

{
  const profile=resolveRenderProfile();
  assert.deepEqual(profile.passes,["ambientOcclusion","bloom","toneMap"]);
  const dark=resolveRenderProfile({lights:[],exposure:0,backgroundColor:0,
    quality:{effects:false,shadows:false,renderScale:.75,antialias:false,gain:[0,1,1]}});
  assert.equal(dark.background,0);
  assert.equal(dark.environment,0);
  assert.deepEqual(displayColor([1,2,3],dark),[0,0,0]);
  assert.deepEqual(dark.passes,["colorGrade","toneMap"]);
  assert(!dark.adaptive && !dark.shadows && !dark.antialias);
  assert.equal(resolveRenderProfile({quality:{effects:false,bloom:.3}}).bloom,.3);
  for(const quality of [{gain:[1,0]},{shadows:"on"},{toneMapping:"?"},{renderScale:0},{targetFps:0}])
    assert.throws(()=>resolveRenderProfile({quality}));
  const lens=describeSceneCamera();
  assert(frameSceneCamera(lens,2,.5).distance>frameSceneCamera(lens,2,2).distance);
  const fixed={distance:10,near:.03,far:50};
  assert.deepEqual(frameSceneCamera(describeSceneCamera(fixed),300,.5,fixed),fixed);
  const paint={metallic:.6,roughness:.8,textures:{baseColor:{imageId:"swatch"}}};
  const result=resolveAuthoringSurface(paint,{roughness:.4},{roughness:0,textures:{baseColor:{wrapS:"CLAMP_TO_EDGE"}}});
  assert.equal(result.metallic,.6);
  assert.equal(result.roughness,0);
  assert.equal(result.textures.baseColor.imageId,"swatch");
  assert.equal(result.textures.baseColor.wrapS,"CLAMP_TO_EDGE");
  assert.equal(paint.textures.baseColor.wrapS,undefined);
}

const kits = ["Contracts","Lifecycle","Device","Surface","Resource","Buffer","Texture","Shader"]
  .flatMap(key=>r["createRender"+key+"Domain"]());
const engine = createEngine({kits:[...kits,...createMaterialDomain(),...r.createRenderLightingDomain(),...r.createRenderPipelineDomain()]});
const {n} = engine;
const manifests = [...r.RENDER_PIPELINE_KIT_MANIFESTS,...r.RENDER_LIGHTING_KIT_MANIFESTS];
assert.equal(manifests.length,28);
for (const manifest of manifests) {
  const entry = await import("nexusengine"+manifest.source.publicSubpath.slice(1));
  const api = n[manifest.apiName];
  engine.installKit(entry[manifest.source.exportName]());
  assert.equal(n[manifest.apiName],api);
  assert.ok(Object.isFrozen(api));
  for (const name of ["update","applyCommand","getSnapshot","loadSnapshot","reset"])
    assert.equal(name in api,false);
}

const sun = createLightingDescriptor({id:"sun",direction:[0,-1,0],castsShadow:true});
const sample = {normal:[0,1,0],position:[0,0,0]};
const material = {parameters:[{slotId:"baseColor",value:[0.8,0.4,0.2,1]}]};
const evaluate = n.renderLightBinding.evaluate;
assert.deepEqual(evaluate(material,[sun],sample),[0.8,0.4,0.2,1]);
const atlas = {width:2,height:1,depths:[0.3,0.9]};
for (const [u,expected] of [[0,0],[1,1]]) {
  const visibility = n.renderShadowMap.evaluate(atlas,u,0,0.6);
  assert.equal(evaluate(material,[{...sun,visibility}],sample)[0],0.8*expected);
}
const point = {kind:"point",id:"lamp",position:[0,2,0]};
assert.deepEqual(n.renderPointLight.evaluate(point,sample),[0.25,0.25,0.25]);
assert.equal(n.renderSpotLight.evaluate({...point,direction:[0,1,0],outerAngle:1},sample)[0],0);
assert.ok(n.renderAreaLight.evaluate({...point,halfU:[1,0,0],halfV:[0,0,1]},sample)[0]>0);
assert.deepEqual(n.renderAmbientLight.evaluate({color:"#ff0000"}),[1,0,0]);
assert.deepEqual(n.renderDirectionalLight.evaluate(sun,{normal:[0,-1,0]}),[0,0,0]);
const lights = [sun,{...point,range:1}];
const volume = {center:[0,0,0],radius:0.5};
assert.deepEqual(n.renderLightCulling.evaluate(lights,volume),["sun"]);
assert.deepEqual(n.renderLightCluster.evaluate(lights,[volume,{...volume,radius:1}]),[["sun"],["sun","lamp"]]);
assert.deepEqual(n.renderShadowCaster.evaluate(lights),["sun"]);
assert.equal(n.renderContactShadow.evaluate([{ray:0.8,scene:0.7}],0.2),0);
assert.deepEqual([5,5.1,10,11].map(z=>n.renderCascadedShadow.evaluate([5,10],z)),[0,1,1,-1]);
assert.throws(()=>n.renderCascadedShadow.evaluate([5,4],1));
assert.throws(()=>evaluate(material,[{kind:"unknown"}],sample));
assert.throws(()=>n.renderShadowMap.evaluate(atlas,2,0,0));

const a = n.renderColorAttachment.compile({id:"a",width:8,height:8,format:"rgba8",samples:4});
const b = {...a,id:"b",samples:1};
const depth = n.renderDepthAttachment.compile({...a,id:"depth",kind:"depth",format:"depth24"});
assert.equal(n.renderStencilAttachment.compile({...b,kind:"stencil",format:"stencil8"}).kind,"stencil");
assert.deepEqual(n.renderAttachment.compile(a),a);
const resolve = n.renderResolveAttachment.compile(a,b);
const draw = n.renderPass.compile({id:"draw",writes:["a","depth","b"],metadata:{resolves:[resolve]}});
const present = {id:"present",reads:["b"],requires:["draw"]};
const graph = {attachments:[a,b,depth],passes:[present,draw]};
assert.deepEqual(n.renderGraph.compile(graph).steps.map(s=>s.pass.id),["draw","present"]);
assert.equal(n.renderGraphValidation.compile(graph).valid,true);
const calls = [];
const backend = {
  allocate({id}) { calls.push("+"+id); return id; },
  draw(pass,state,reads,targets) { calls.push(pass.id); return [reads,targets]; },
  resolve(from,to) { calls.push(from+">"+to); },
  release(id) { calls.push("-"+id); }
};
for (const invalid of [
  {passes:[present,{...draw,requires:["present"]}]},
  {attachments:[a,depth]}, {attachments:[a,{...b,width:4},depth]},
  {attachments:[a,b,{...depth,samples:1}]}, {passes:[{id:"missing",reads:["unknown"]}]}
]) {
  assert.equal(n.renderGraphValidation.compile({...graph,...invalid}).valid,false);
  await assert.rejects(r.executeRenderGraph({...graph,...invalid},backend));
  assert.deepEqual(calls,[]);
}
assert.deepEqual(await r.executeRenderGraph(graph,backend),[[[],["a","depth"]],[["b"],[]]]);
assert.deepEqual(calls,["+a","+b","+depth","draw","a>b","present","-depth","-b","-a"]);
calls.length = 0;
await assert.rejects(r.executeRenderGraph(graph,{...backend,allocate(entry) {
  return entry.id==="b" ? null : backend.allocate(entry);
}}),/Allocation/);
assert.deepEqual(calls,["+a","-a"]);
calls.length = 0;
await assert.rejects(r.executeRenderGraph(graph,{...backend,draw(){throw Error("lost");},
  release(id){backend.release(id); if (id==="b") throw Error("release");}}),AggregateError);
assert.deepEqual(calls.slice(-3),["-depth","-b","-a"]);
assert.equal(n.renderPipelineCache.compile([{}, {depth:{write:true}},{depth:{write:false}}]).length,2);
assert.equal(n.renderPipelineState.compile().depth.func,"less");
for (const [name,bad] of [["DepthState",{func:"bad"}],["StencilState",{reference:256}],
  ["RasterState",{frontFace:"reverse"}],["BlendState",{mode:"bad"}],["CullingState",{face:true}],
  ["PolygonOffset",{units:Infinity}]]) assert.throws(()=>n["render"+name].compile(bad));

// A single pure light can be installed without the renderer or any mutable store.
{
  const manifest = manifests.find(m=>m.apiName==="renderAmbientLight");
  const factory = (await import("nexusengine"+manifest.source.publicSubpath.slice(1)))[manifest.source.exportName];
  const kit = factory(), engine = createEngine({kits:[kit]});
  assert.deepEqual(kit.requires,[]);
  assert.deepEqual(kit.resources,{});
  const {sequence,renderAmbientLight}=engine.n;
  const light={id:"Light",version:"1",inputs:{energy:"number"},defaults:{energy:2},
    steps:["left","right"].map(id=>({id,use:"renderAmbientLight.evaluate",bind:{intensity:"input.energy"}})),
    outputs:{a:"left.value",b:"right.value"}};
  const result=await sequence.run(light);
  assert.deepEqual(result.a,renderAmbientLight.evaluate({intensity:2}));
  assert.deepEqual(result.a,result.b);
  light.steps[1].bind.intensity={value:0};
  const recorded=await sequence.run(light,{energy:3},{record:true});
  assert.deepEqual(recorded.outputs,{a:[3,3,3],b:[0,0,0]});
  assert.deepEqual((await sequence.reproduce(recorded.receipt)).outputs,recorded.outputs);
  light.steps[1].bind.intensity={value:"bad"};
  assert.equal(sequence.lint(light).ok,false);
  light.steps[1].bind={args:{value:[{}]}};
  assert.equal(sequence.lint(light).ok,false);
}

calls.length = 0;
await assert.rejects(r.executeRenderGraph(graph,{...backend,allocate:()=>42}),/Aliased attachment/);
assert.deepEqual(calls,["-42"]);
