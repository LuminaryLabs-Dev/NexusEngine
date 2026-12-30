import assert from "node:assert/strict";
import { createEngine } from "nexusengine";
import * as r from "nexusengine/domains/render";
import { createMaterialDomain } from "nexusengine/domains/material";
import { areaLightSamples,diffuseBounce } from "nexusengine/domains/render/lighting";
import { createLightingDescriptor,describeSceneLights } from "nexusengine/domains/lighting";

import { resolveRenderProfile, displayColor } from "nexusengine/domains/render/pipeline/quality";
import { frameSceneCamera, describeSceneCamera } from "nexusengine/domains/camera";
import { resolveAuthoringSurface } from "nexusengine/domains/authoring/material";

{
  const profile=resolveRenderProfile();
  assert.deepEqual(profile.passes,["ambientOcclusion","contactShadow","screenSpaceReflection","bloom","toneMap"]);
  const dark=resolveRenderProfile({lights:[],exposure:0,backgroundColor:0,
    quality:{effects:false,shadows:false,renderScale:.75,antialias:false,gain:[0,1,1]}});
  assert.equal(dark.background,0);
  assert.equal(dark.environment,0);
  assert.deepEqual(displayColor([1,2,3],dark),[0,0,0]);
  assert.deepEqual(dark.passes,["colorGrade","toneMap"]);
  assert(!dark.adaptive && !dark.shadows && !dark.antialias);
  assert.equal(resolveRenderProfile({quality:{effects:false,bloom:.3}}).bloom,.3);
  const disabled=resolveRenderProfile({quality:{indirect:0,shadowSoftness:0,surfaceDetail:0,
    probeStrength:0,screenSpaceReflections:0,contactShadows:0,cascades:false}});
  for(const key of ["indirect","shadowSoftness","surfaceDetail","probeStrength","screenSpaceReflections","contactShadows"])
    assert.equal(disabled[key],0);
  assert.equal(disabled.cascades,false);
  assert.equal(dark.indirect,0);
  assert.equal(profile.reflections,"auto");
  assert.equal(dark.probeStrength,0);
  const custom=resolveRenderProfile({lights:[{kind:"ambient"}]});
  assert.equal(custom.environment,0);
  assert.equal(custom.indirect,0);
  assert.equal(custom.probeStrength,profile.probeStrength);
  const off=resolveRenderProfile({quality:{reflections:"off",probeStrength:.9,screenSpaceReflections:1}});
  assert.equal(off.probeStrength,0);
  assert.equal(off.screenSpaceReflections,0);
  assert(!off.passes.includes("screenSpaceReflection"));
  assert.equal(off.environment,profile.environment);
  assert.equal(resolveRenderProfile({quality:{reflections:"on",effects:false}}).probeStrength,profile.probeStrength);
  assert.equal(resolveRenderProfile({quality:{reflections:"on",probeStrength:0}}).probeStrength,0);
  for(const reflections of [null,true,"high"])assert.throws(()=>resolveRenderProfile({quality:{reflections}}));
  const [panel]=describeSceneLights([{kind:"area",intensity:8,position:[0,2,0],halfU:[1,0,0],halfV:[0,0,1]}]);
  const samples=areaLightSamples(panel);
  assert.equal(samples.length,4);
  assert.equal(samples.reduce((s,t)=>s+t.intensity,0),panel.intensity);
  const surface={albedo:[1,0,0],area:1,normal:[0,1,0],position:[0,0,0]};
  const bounce=diffuseBounce([panel],[surface]);
  assert(bounce[0]>0 && bounce[1]===0 && bounce[2]===0);
  assert.deepEqual(diffuseBounce([panel],[{...surface,metallic:1}]),[0,0,0]);
  const coated=resolveAuthoringSurface({transmission:.7,clearcoat:.8,ior:1.46},
    {clearcoatRoughness:.25,detailSeed:3},{detail:0,environmentIntensity:0,transmission:0});
  assert.deepEqual([coated.transmission,coated.clearcoat,coated.clearcoatRoughness,coated.ior,
    coated.environmentIntensity,coated.detail,coated.detailSeed],[0,.8,.25,1.46,0,0,3]);
  assert.throws(()=>resolveAuthoringSurface({ior:.4}));
  for(const quality of [{detailSeed:1.5},{cascades:3},{probeStrength:1.4},{shadowSoftness:-1},{gain:[1,0]},{shadows:"on"},{toneMapping:"?"},{renderScale:0},{targetFps:0}])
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
assert.equal(manifests.length,31);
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

// Direct and reflected energy are separate. Disable shadows without
// changing the light or the geometry, and exercise the installed surface.
{
  const {describeHybridLighting,lightingInterval}=await import("nexusengine/domains/lighting");
  const {lightmapLayout}=await import("nexusengine/domains/authoring/uv");
  const {probeCorners}=await import("nexusengine/domains/render/lighting");
  const policy=describeHybridLighting({period:20,keyframes:[{tick:0},{tick:10}],
    nodes:{post:{mode:"baked",indirect:0}},materials:{copper:{indirect:.9}}},resolveRenderProfile());
  assert.deepEqual(lightingInterval(policy,15),{from:1,to:0,weight:.5});
  assert.deepEqual(lightingInterval(policy,20),{from:0,to:1,weight:0});
  assert.equal(policy.nodes.post.indirect,0);
  assert.throws(()=>describeHybridLighting({spacing:0},resolveRenderProfile()));
  assert.throws(()=>describeHybridLighting({keyframes:[{tick:1}]},resolveRenderProfile()));
  const fixed=describeHybridLighting({tileSize:4,bounces:0,meshes:{arch:{tileSize:2}}},resolveRenderProfile());
  assert.equal(fixed.adaptiveSampling,false);
  assert.deepEqual(fixed.meshes.arch,{tileSize:2,adaptiveSampling:false});
  assert.equal(fixed.bounces,0);
  for(const invalid of [{bounces:9},{bounces:-1},{convergence:-1},{adaptiveSampling:2},{nodes:{a:{tileSize:17}}}])
    assert.throws(()=>describeHybridLighting(invalid,resolveRenderProfile()));
  const packed=lightmapLayout(4,[2,6,3,2]);
  const used=new Set();
  for(const {x,y,size} of packed.charts)for(let row=y;row<y+size;row++)for(let col=x;col<x+size;col++){
    assert(col<packed.width&&row<packed.height&&!used.has(row*packed.width+col));
    used.add(row*packed.width+col);
  }
  const layout=lightmapLayout(2);
  assert(layout.uv[2]<layout.uv[6]);
  const request={lights:[sun],samples:[sample],triangles:[
    {a:[-1,1,-1],b:[1,1,-1],c:[0,1,1],emission:[1,0,0]}]};
  const [covered]=n.renderLightBaking.evaluate(request);
  assert.deepEqual(covered.direct,[0,0,0]);
  assert(covered.indirect[0]>0&&covered.indirect[1]===0&&covered.indirect[2]===0);
  assert.deepEqual(n.renderLightBaking.evaluate({...request,shadows:false})[0].direct,[1,1,1]);
  // A downward-facing receiver only sees the floor. The emitter above
  // must first illuminate that floor before the receiver can see red.
  const corridor={lights:[],samples:[{position:[0,.5,0],normal:[0,-1,0]}],triangles:[
    request.triangles[0],{a:[-1,0,-1],b:[0,0,1],c:[1,0,-1],albedo:[.8,.2,.2]}]};
  const bounce=(bounces,convergence=0)=>n.renderLightBaking.evaluate({...corridor,bounces,convergence})[0].indirect;
  assert.deepEqual(bounce(1),[0,0,0]);
  assert(bounce(2)[0]>0&&bounce(4)[0]>bounce(2)[0]);
  assert.deepEqual(bounce(8,1),bounce(2));
  assert.deepEqual(bounce(8).slice(1),[0,0]);
  assert(bounce(8)[0]<Math.PI);
  assert.deepEqual(n.renderLightBaking.evaluate({...request,bounces:0})[0].indirect,[0,0,0]);
  const p=[-1.25,.5,2.1];
  const coords=probeCorners(p,1).map(c=>c.position);
  const interpolated=n.renderIrradianceProbe.evaluate(p,1,coords);
  assert(interpolated.every((v,i)=>Math.abs(v-p[i])<1e-9));
  assert.deepEqual(n.renderLightBlending.evaluate([1,0,0],[0,1,0],.25),[.75,.25,0]);
  assert.throws(()=>n.renderLightBlending.evaluate([1,0,0],[0,1,0],NaN));
  const doc={id:"Bake",version:"1",inputs:{request:"object"},
    steps:[{id:"map",use:"lighting.bake",bind:{request:"input.request"}}],outputs:{lit:"map.samples"}};
  const baked=await n.sequence.run(doc,{request},{record:true});
  assert.deepEqual(baked.outputs.lit,[covered]);
  assert.deepEqual((await n.sequence.reproduce(baked.receipt)).outputs,baked.outputs);
}
