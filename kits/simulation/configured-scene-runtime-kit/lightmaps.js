// Shared by the configured scene, offline Build and procedural cell loaders.
// No viewer objects, game ticks or provider handles enter the saved product.
import { hashAssetValue } from "nexusengine/domains/asset/registry";
import { transformPoint } from "nexusengine/domains/authoring";
import { evaluateAuthoringMesh } from "nexusengine/domains/authoring/mesh";
import { lightmapLayout } from "nexusengine/domains/authoring/uv";
import { resolveAuthoringSurface } from "nexusengine/domains/authoring/material";
import { assemblyLamp,worldLamp } from "nexusengine/domains/lighting";
import { lightingBatches,lightCluster,probeCorners } from "nexusengine/domains/render/lighting";
import { resolveScenePresentation } from "./presentation.js";

export { lightingBatches };
const version="nexus.irradiance/3";
const axis=[0,1,2];
const length=v=>Math.hypot(...v)||1;
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const clean=v=>v.map(x=>Math.fround(x));
const vector=(values,i)=>axis.map(k=>Math.fround(values[i*3+k]));
export function receiverPolicy(policy,id,material,meshId) {
  return {mode:policy.mode,indirect:policy.indirect,tileSize:policy.tileSize,adaptiveSampling:policy.adaptiveSampling,
    ...meshId!=null&&Object.hasOwn(policy.meshes??{},meshId)&&policy.meshes[meshId],
    ...Object.hasOwn(policy.materials,material)&&policy.materials[material],
    ...Object.hasOwn(policy.nodes,id)&&policy.nodes[id]};
}

export function lightingMesh({id,meshId,positions,indices,groups=[],materials,matrix,cast=true,receive=true},policy) {
  const count=Math.floor((indices?.length||positions.length/3)/3);
  if(!count)return null;
  const points=[],faces=[],stride=Math.max(1,Math.ceil(count/policy.maxTriangles));
  const keys=materials.map(m=>{
    const k=receiverPolicy(policy,id,m.id,meshId);
    if(policy.bounces===0)k.indirect=0;
    return k;
  });
  const lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x);
  function point(i) {
    const k=indices?.length?indices[i]:i;
    if(!points[k]){
      const p=clean(transformPoint(matrix,vector(positions,k)));
      for(const j of axis){lo[j]=Math.min(lo[j],p[j]);hi[j]=Math.max(hi[j],p[j]);}
      points[k]=p;
    }
    return points[k];
  }
  // Oversized receivers use the probe grid. Retain a bounded sample of
  // their source geometry so they can still contribute to the field.
  for(let i=0;i<count;i+=stride){
    const j=i*3,slot=groups.find(g=>j>=g.start&&j<g.start+g.count);
    const index=materials.length===1?0:(slot?.materialIndex??slot?.material??0);
    const m=materials[index]??materials[0];
    const a=point(j),b=point(j+1),c=point(j+2);
    const u=b.map((x,k)=>x-a[k]),v=c.map((x,k)=>x-a[k]);
    const n=axis.map(k=>u[(k+1)%3]*v[(k+2)%3]-v[(k+1)%3]*u[(k+2)%3]);
    const normal=Math.hypot(...n)?n.map(x=>x/length(n)):[0,1,0];
    faces.push({a,b,c,normal,albedo:clean(m.color.map(x=>x*(1-m.metallic))),
      emission:clean(m.emission),cast:cast&&m.opaque,index});
  }
  const center=lo.map((x,i)=>(x+hi[i])/2);
  // Surface contribution is independent of how the owner displays it.
  const surface=hashAssetValue(faces);
  const stamp=hashAssetValue([id,surface,receive,keys.map(k=>k.mode),count]);
  const minimum=faces.reduce((sum,f)=>{
    const k=keys[f.index]??keys[0];
    return sum+(k.adaptiveSampling?2:k.tileSize)**2;
  },0);
  return {id,faces,keys,receive,center,radius:distance(center,hi),surface,stamp,
    oversize:stride>1||minimum>65536||minimum*24>policy.memoryBytes};
}

// A multi-material mesh may need both spatial samples and a chart.
export function receiverModes(mesh,moving=false) {
  const active=mesh.keys.filter(k=>k.mode!=="realtime"&&(k.indirect||k.mode==="baked"));
  const dynamic=moving||mesh.oversize;
  return {mapped:!dynamic&&active.some(k=>k.mode!=="probe"),
    sampled:active.some(k=>k.indirect&&(dynamic||k.mode==="probe"))};
}
export function lightingRigs(settings,attached=[]) {
  const rigs=settings.rigs.length?settings.rigs:[settings.lights];
  const lamps=attached.slice().sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  return rigs.map(rig=>[...rig,...lamps]);
}

// Include only lamps intersecting the receiving geometry or an actual
// reflector. Index by position because two prefabs can reuse a light ID.
function nearbyLights(lights,volumes){
  const sources=lights.map((l,id)=>({...l,id}));
  const indices=new Set(lightCluster(sources,volumes).flat());
  return lights.filter((_,i)=>indices.has(i)).slice(0,128);
}

function chartSize({a,b,c,normal,emission},key,lights){
  if(!key.adaptiveSampling)return key.tileSize;
  const u=b.map((v,k)=>v-a[k]),v=c.map((x,k)=>x-a[k]);
  const area=Math.hypot(...axis.map(k=>u[(k+1)%3]*v[(k+2)%3]-v[(k+1)%3]*u[(k+2)%3]))/2;
  const span=Math.max(distance(a,b),distance(b,c),distance(c,a));
  const aspect=Math.min(2,span/Math.sqrt(4*area+1e-8));
  let contrast=Math.min(1,Math.max(...emission));
  for(const l of lights){
    if(!l.intensity||l.kind==="ambient"||l.kind==="hemisphere")continue;
    if(l.kind==="directional"){
      const dir=l.direction??l.position??[0,1,0];
      const grazing=1-Math.abs(normal.reduce((r,n,i)=>r+n*dir[i],0))/length(dir);
      if(l.castsShadow)contrast=Math.max(contrast,grazing*.5);
    }else{
      const p=l.position??[0,0,0],d=Math.min(distance(a,p),distance(b,p),distance(c,p));
      if(l.range&&d>l.range+span)continue;
      contrast=Math.max(contrast,Math.min(1,l.intensity/(1+d*d))*Math.min(1,span/(.1+d)));
    }
  }
  const density=Math.sqrt(area)*(.8+.25*aspect+contrast);
  return Math.max(2,Math.min(16,key.tileSize*3,Math.ceil(1+key.tileSize*density)));
}

// Keep UV coordinates identical across a weather transition. Resolution
// follows world-space detail, independent of the camera and frame rate.
export function meshLayout(mesh,policy,rigs=[]) {
  const lights=rigs.flatMap(rig=>nearbyLights(rig,[mesh]));
  const keys=mesh.faces.map(f=>mesh.keys[f.index]??mesh.keys[0]);
  const sizes=mesh.faces.map((f,i)=>chartSize(f,keys[i],lights));
  const limit=Math.min(65536,Math.floor(policy.memoryBytes/24));
  while(sizes.reduce((sum,n)=>sum+n*n,0)>limit){
    let smaller=false;
    for(let i=0;i<sizes.length;i++)if(keys[i].adaptiveSampling&&sizes[i]>2){sizes[i]--;smaller=true;}
    if(!smaller)throw RangeError("Lightmap exceeds sample budget");
  }
  const {width,height,charts,uv}=lightmapLayout(mesh.faces.length,sizes);
  const pixels=[];
  for(const [i,chart] of charts.entries()){
    for(let y=0;y<chart.size;y++)for(let x=0;x<chart.size;x++)
      pixels.push([(chart.y+y)*width+chart.x+x,mesh.faces[i].index]);
  }
  // A verified record only needs the pixel mapping. Evaluate positions on
  // a miss, and let the job release that scratch space after publication.
  return {uv,width,height,pixels,sizes,charts,stamp:hashAssetValue(sizes),
    get samples(){
      const values=[];
      for(const [i,{a,b,c,normal}] of mesh.faces.entries()){
        const size=sizes[i];
        for(let y=0;y<size;y++)for(let x=0;x<size;x++){
          const scale=Math.max(size-1,x+y);
          const position=a.map((v,k)=>v+((b[k]-v)*x+(c[k]-v)*y)/scale);
          values.push({position,normal,receive:mesh.receive,direct:keys[i].mode==="baked"});
        }
      }
      return values;
    }};

}

// Select the nearest surface bounds first, keeping adjacent triangles
// together. Hash only the actual contributors within the triangle budget.
export function lightRegion(meshes,receiver,lights,settings,probe=false,layout) {
  const {lighting:p,quality}=settings;
  const {center,radius}=receiver;
  const local=[];
  let available=0;
  for(const mesh of meshes){
    const gap=distance(mesh.center,center)-mesh.radius;
    if(gap>radius+p.reach)continue;
    local.push({mesh,gap:mesh===receiver?-Infinity:gap});
    available+=mesh.faces.length;
  }
  local.sort((a,b)=>a.gap-b.gap||(a.mesh.id<b.mesh.id?-1:a.mesh.id>b.mesh.id?1:0));
  const triangles=[],sources=[],volumes=[receiver];
  for(const {mesh} of local){
    const n=p.maxTriangles-triangles.length;
    if(!n)break;
    const full=mesh.faces.length<=n;
    const faces=full?mesh.faces:mesh.faces.slice(0,n);
    triangles.push(...faces);
    sources.push([mesh.id,full?mesh.surface:hashAssetValue(faces)]);
    if(mesh!==receiver&&p.bounces)volumes.push(mesh);
  }
  const selected=nearbyLights(lights,volumes);
  const stamp=probe?center:[receiver.stamp,layout?.stamp??meshLayout(receiver,p,[lights]).stamp];
  const dependencies=[version,p.reach,p.bounces,p.convergence,quality.shadows,stamp,sources,selected];
  const key=version+"/"+hashAssetValue(dependencies)+"-"+hashAssetValue([...dependencies].reverse());
  return {key,probe,center,limited:available>p.maxTriangles,
    request:{triangles,lights:selected,reach:p.reach,shadows:quality.shadows,
      bounces:p.bounces,convergence:p.convergence}};
}

export function sampleBatch(region,layout) {
  const samples=region.probe?[{position:region.center}]:layout.samples;
  return {...region.request,samples};
}

export function lightRecord(key,values) {
  const rgb=values.flatMap(({direct,indirect})=>[...direct,...indirect]).map(Math.fround);
  if(!rgb.every(v=>Number.isFinite(v)&&v>=0))throw RangeError("Invalid baked irradiance");
  return {key,rgb,digest:hashAssetValue([key,rgb])};
}
export function validLightRecord(record,key,count) {
  return record?.key===key&&Array.isArray(record.rgb)&&record.rgb.length===count*6&&
    record.rgb.every(v=>Number.isFinite(v)&&v>=0)&&record.digest===hashAssetValue([key,record.rgb]);
}

// Offline input is a resolved authoring scene. Never run gameplay to discover
// geometry and never write lightmap coordinates back into the source mesh.
export function precomputeSceneLighting(scene,playback={},previous=[]) {
  const settings=resolveScenePresentation(playback),p=settings.lighting;
  if(!p.enabled||!p.memoryBytes)return [];
  const matrices=new Map((scene.instances??[]).map(o=>[o.id,o.worldMatrix]));
  const byId=new Map((scene.assembly?.nodes??[]).map(n=>[n.id,n]));
  const visible=n=>n&&n.visible!==false&&n.included!==false&&(!n.parent||visible(byId.get(n.parent)));
  const nodes=[...byId.values()].filter(n=>n.meshId&&visible(n));
  const attached=[];
  for(const light of scene.assembly?.lights??[]){
    const owner=byId.get(light.nodeId);
    if(!visible(owner))continue;
    const matrix=matrices.get(owner.id)??owner.worldMatrix,d=assemblyLamp(light);
    attached.push(worldLamp({...d,position:transformPoint(matrix,d.position),
      target:d.target&&transformPoint(matrix,d.target)}));
  }
  const rigs=lightingRigs(settings,attached);
  const prior=new Map(previous.map(r=>[r.key,r]));
  const geometry=new Map();
  const meshes=nodes.map(n=>{
    if(!geometry.has(n.meshId))geometry.set(n.meshId,
      evaluateAuthoringMesh(scene.meshes[n.meshId],{smooth:settings.quality.smooth}));
    const source=geometry.get(n.meshId);
    const render=scene.components?.[n.id]?.render??{};
    const materials=(n.materials?.length?n.materials:[""]).map(id=>{
      const m=resolveAuthoringSurface(settings.material,scene.materials?.[id]??{},render.material??{});
      return {id,color:m.baseColor.slice(0,3),emission:m.emissive.slice(0,3),metallic:m.metallic,opaque:m.alphaMode!=="BLEND"};
    });
    return lightingMesh({...source,id:n.id,meshId:n.meshId,matrix:matrices.get(n.id)??n.worldMatrix,
      materials,cast:render.castShadow,receive:render.receiveShadow},p);
  }).filter(Boolean);
  const records=new Map();
  let bytes=0;
  for(const mesh of meshes){
    const {mapped,sampled}=receiverModes(mesh);
    for(const probe of [false,true]){
      if(!(probe?sampled:mapped))continue;
      const layout=probe?null:meshLayout(mesh,p,rigs);
      for(const lights of rigs){
        const targets=probe?probeCorners(mesh.center,p.spacing).map(c=>({center:c.position,radius:0})):[mesh];
        for(const target of targets){
          const region=lightRegion(meshes,target,lights,settings,probe,layout);
          if(records.has(region.key))continue;
          const count=probe?1:layout.pixels.length;
          bytes+=count*24;
          if(bytes>p.memoryBytes)throw RangeError("Build lighting exceeds the configured budget");
          const hit=prior.get(region.key);
          if(validLightRecord(hit,region.key,count)){
            records.set(region.key,hit);
            continue;
          }
          const iterator=lightingBatches(sampleBatch(region,layout));
          let result;
          do{result=iterator.next();}while(!result.done);
          records.set(region.key,lightRecord(region.key,result.value));
        }
      }
    }
  }
  return [...records.values()];
}
