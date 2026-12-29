import { createAssetResidency } from "nexusengine/domains/asset";
import { terrainRequests } from "nexusengine/domains/world/terrain";
import * as T from "three";
import { lightingInterval,worldLamp } from "nexusengine/domains/lighting";
import { blendLighting,probeCorners,sampleIrradiance } from "nexusengine/domains/render/lighting";
import { lightingMesh,meshLayout,lightRegion,receiverModes,lightingRigs } from "../lightmaps.js";
import { createLightCache } from "../lighting-cache.js";
import { lightingStorage } from "./lighting-storage.js";

const keyOf=m=>[m.name,...m.color.toArray(),m.metalness,...m.emissive.toArray(),m.emissiveIntensity,
  m.visible,m.transparent,m.opacity,m.map?.version];
function materialData(m) {
  return {id:m.name,color:m.color.toArray(),metallic:m.metalness,
    emission:m.emissive.toArray().map(x=>x*m.emissiveIntensity),opaque:m.visible&&!m.transparent};
}
const initial=new WeakMap();
function bind(item,texture,bake) {
  const {object,mesh}=item;
  for(const [index,m] of [].concat(item.material??object.material).entries()){
    const k=mesh.keys[index];
    const next=k.mode==="realtime"?null:texture;
    if(!next){
      const old=initial.get(m);
      if(old){Object.assign(m,old);initial.delete(m);m.needsUpdate=true;}
      continue;
    }
    if(!initial.has(m))initial.set(m,{lightMap:m.lightMap,lightMapIntensity:m.lightMapIntensity,
      onBeforeCompile:m.onBeforeCompile,customProgramCacheKey:m.customProgramCacheKey});
    const original=initial.get(m);
    if(m.lightMap===next)continue;
    m.lightMap=next;
    m.lightMapIntensity=item.probe?k.indirect:1;
    // Keep the authored shader hook and specular response. A finished direct
    // map replaces the diffuse terms once, with full restoration on detachment.
    if(bake&&k.mode==="baked"){
      const programKey=original.customProgramCacheKey.call(m);
      m.customProgramCacheKey=()=>programKey+"-baked-diffuse";
      m.onBeforeCompile=function(shader,renderer){
        original.onBeforeCompile.call(this,shader,renderer);
        shader.fragmentShader=shader.fragmentShader.replace("#include <lights_fragment_maps>",
          "reflectedLight.directDiffuse = vec3(0.0);\nirradiance = vec3(0.0);\n#include <lights_fragment_maps>");
      };
    }
    m.needsUpdate=true;
  }
}
function detach(item){
  if(!item.texture)return;
  bind(item,null,false);
  item.texture.dispose();item.texture=null;
  if(item.chart){item.object.geometry=item.source;item.chart.dispose();item.chart=null;}
  item.applied=null;item.displayed=null;item.linear=null;item.next=null;item.remaining=0;
}
// A changed light can change chart density. Carry the displayed values
// into the new chart before starting the existing temporal blend.
function remap(item){
  const old=item.displayed,next=item.layout;
  const result=new Float32Array(next.width*next.height*3);
  for(const [i,c] of next.charts.entries()){
    const prior=old.charts[i],scale=(prior.size-1)/(c.size-1);
    for(let y=0;y<c.size;y++)for(let x=0;x<c.size;x++){
      const from=(prior.y+Math.round(y*scale))*old.width+prior.x+Math.round(x*scale);
      const to=(c.y+y)*next.width+c.x+x;
      for(let k=0;k<3;k++)result[to*3+k]=item.linear[from*3+k];
    }
  }
  return result;
}
function publish(item,data,probe,frames,key) {
  const {width,height}=probe?{width:1,height:1}:item.layout;
  const resize=item.texture&&!item.probe&&!probe&&item.displayed.stamp!==item.layout.stamp;
  if(!item.texture||item.probe!==probe||resize){
    const carry=resize?remap(item):null;
    detach(item);
    item.displayed=probe?null:item.layout;
    if(!probe){
      const source=item.source;
      item.chart=source.index?source.toNonIndexed():source.clone();
      item.chart.setAttribute("uv2",new T.BufferAttribute(item.layout.uv,2));
      item.object.geometry=item.chart;
    }
    const texture=new T.DataTexture(new Uint16Array(width*height*4),width,height,T.RGBAFormat,T.HalfFloatType);
    texture.channel=probe?0:2;
    texture.minFilter=texture.magFilter=T.LinearFilter;
    item.probe=probe;item.texture=texture;
    item.linear=carry??new Float32Array(data.length);
    if(!carry&&!probe&&item.mesh.keys.some(k=>k.mode==="baked"))item.linear.set(data);
  }
  item.applied=key;
  item.next=data;item.remaining=Math.max(1,frames);
}
function advance(item) {
  if(!item.texture)return;
  bind(item,item.texture,!item.probe);
  if(!item.remaining)return;
  const pixels=item.texture.image.data;
  for(let i=0;i<item.linear.length;i++){
    item.linear[i]+=(item.next[i]-item.linear[i])/item.remaining;
    const offset=Math.floor(i/3)*4;
    pixels[offset+i%3]=T.DataUtils.toHalfFloat(Math.min(65504,item.linear[i]));
    pixels[offset+3]=0x3c00;
  }
  item.remaining--;item.texture.needsUpdate=true;
}
function positionData(position){
  if(!position.isInterleavedBufferAttribute&&!position.normalized)return position.array;
  const data=new Float32Array(position.count*3),point=new T.Vector3();
  for(let i=0;i<position.count;i++)point.fromBufferAttribute(position,i).toArray(data,i*3);
  return data;
}
function localLamp(lamp){
  const p=new T.Vector3().setFromMatrixPosition(lamp.matrixWorld);
  const {range,...source}=lamp.userData.assemblyLight;
  const target=lamp.target?new T.Vector3().setFromMatrixPosition(lamp.target.matrixWorld).toArray():null;
  return worldLamp({...source,position:p.toArray(),target,color:lamp.color.toArray(),intensity:lamp.intensity,
    ...(lamp.distance>0&&{range:lamp.distance}),castsShadow:lamp.castShadow});
}

export function hybridView(scene,settings) {
  const p=settings.lighting;
  if(!p?.enabled||!p.memoryBytes||(!p.budgetMs&&!settings.lightingHost?.records?.length))return;
  let store;
  if(p.cache&&!settings.lightingHost?.cache){
    // An opaque or sandboxed origin can deny even reading indexedDB.
    try{if(globalThis.indexedDB)store=lightingStorage(p.memoryBytes);}catch{}
  }
  const cache=createLightCache(settings,store);
  const entries=new Map();
  // Terrain owns cell selection. Active cells and the preload ring share the
  // same coordinate frame and light grid. A superseded load never commits.
  const cells=createAssetResidency({
    load:async(request,{signal})=>{
      const objects=await request.load(request.region,{signal});
      if(!Array.isArray(objects)||objects.some(o=>!o?.isMesh||!o.geometry?.attributes?.position))
        throw TypeError("A lighting cell requires mesh instances");
      return objects;
    },
    release:objects=>{for(const o of objects){const item=entries.get(o);if(item){detach(item);entries.delete(o);}}signature=null;}
  });
  let requested=0,regions=[];
  async function stream(candidates,center,load,options={}){
    const token=++requested;
    const selected=candidates.filter(c=>c.active||Math.max(Math.abs(c.x-center.x),Math.abs(c.z-center.z))<=p.preloadRadius);
    const requests=terrainRequests(selected,center,c=>[JSON.stringify([c.id,c.revision??0])])
      .map((r,i)=>({...r,region:selected[i],load}));
    const state=await cells.transition(requests,options);
    if(token===requested)regions=requests.map(r=>({active:r.region.active,objects:cells.get(r.id)}));
    return state;
  }
  let pass=0,generation=0,signature,rigs,meshes=[],dropped=0,textureBytes=0;
  const targets=new Map();
  function scan(){
    scene.updateMatrixWorld(true);
    let changed=false;
    const attached=[];
    function visit(object,preload=false){
      if(object.isLight&&object.userData.assemblyLight){attached.push(localLamp(object));return;}
      const id=object.userData.lightingId;
      if(!object.isMesh||id==null)return;
      const materials=[].concat(object.material);
      if(!materials.every(m=>m.isMeshStandardMaterial))return;
      let item=entries.get(object);
      if(!item){item={object,source:object.geometry};entries.set(object,item);}
      if(item.material!==object.material){
        if(item.texture){
          for(const m of materials)if(m.lightMap===item.texture)m.lightMap=null;
          detach(item);
        }
        item.material=object.material;item.shape=null;
      }
      item.last=pass;item.preload=preload;
      if(object.geometry!==(item.chart??item.source)){
        const replacement=object.geometry;
        detach(item);item.source=object.geometry=replacement;item.shape=null;
      }
      const g=item.source,pos=g.getAttribute("position"),matrix=object.matrixWorld.elements;
      if(!pos||pos.count<3){
        detach(item);entries.delete(object);changed=true;return;
      }
      const transform=matrix.join(",");
      const shape=JSON.stringify([id,object.userData.meshId,pos.version??pos.data?.version,pos.count,g.index?.version,g.groups,object.castShadow,object.receiveShadow,materials.map(keyOf)]);
      if(!item.mesh||shape!==item.shape||transform!==item.transform){
        const moving=item.mesh&&transform!==item.transform;
        if(moving){
          if(!item.moving)changed=true;
          item.moving=true;item.settle=pass+p.settleFrames;
          if(!item.probe)detach(item);
        }
        if(!item.moving||shape!==item.shape){
          if(item.mesh&&item.shape!==shape)detach(item);
          item.mesh=lightingMesh({id,meshId:object.userData.meshId,positions:positionData(pos),indices:g.index?.array,groups:g.groups,
            matrix,materials:materials.map(materialData),cast:object.castShadow,receive:object.receiveShadow},p);
          item.layout=null;changed=true;
        }
        item.transform=transform;item.shape=shape;
      }
      if(item.moving){
        if(pass>=item.settle){
          item.moving=false;item.transform=null;item.last=pass;item.settle=0;
          item.mesh=lightingMesh({id,meshId:object.userData.meshId,positions:positionData(pos),indices:g.index?.array,groups:g.groups,
            matrix,materials:materials.map(materialData),cast:object.castShadow,receive:object.receiveShadow},p);
          item.transform=transform;item.layout=null;changed=true;
        }else{
          if(!g.boundingBox)g.computeBoundingBox();
          item.mesh.center=g.boundingBox.getCenter(new T.Vector3()).applyMatrix4(object.matrixWorld).toArray();
        }
      }
    }
    scene.traverseVisible(o=>visit(o));
    for(const region of regions)for(const object of region.objects){
      if(entries.get(object)?.last===pass)continue;
      object.updateWorldMatrix(true,false);
      object.userData.lightingId??=object.name||object.uuid;
      visit(object,!region.active);
    }
    for(const [object,item] of entries)if(item.last!==pass){
      detach(item);entries.delete(object);changed=true;
    }
    const lights=settings.rigs.length?settings.rigs:[settings.lights];
    const next=JSON.stringify([lights,attached]);
    if(changed||next!==signature){
      if(next!==signature)for(const item of entries.values())item.layout=null;
      signature=next;generation++;targets.clear();
      meshes=[...entries.values()].filter(i=>!i.moving&&i.mesh).map(i=>i.mesh);
      rigs=lightingRigs(settings,attached);
    }
  }
  function region(target,index,probe,layout) {
    const id=index+":"+(probe?"p"+target.center.join(","):"m"+target.id);
    let value=targets.get(id);
    if(!value){
      value=lightRegion(meshes,target,rigs[index],settings,probe,layout);
      targets.set(id,value);
    }
    value.last=pass;
    return value;
  }
  function illuminate(item,time) {
    const {mesh}=item;
    if(!mesh)return;
    const {mapped,sampled}=receiverModes(mesh,item.moving);
    if(!mapped&&!sampled){detach(item);return;}
    const probe=!mapped;
    if(mapped)item.layout??=meshLayout(mesh,p,rigs);
    const size=probe?8:item.layout.width*item.layout.height*8;
    if(textureBytes+size>p.memoryBytes){detach(item);dropped++;return;}
    textureBytes+=size;
    const {from,to,weight}=time;
    const receivers=sampled?probeCorners(mesh.center,p.spacing).map(c=>({center:c.position,radius:0})):[];
    if(mapped)receivers.unshift(mesh);
    const samples=(index,priority)=>receivers.map(r=>cache.request(region(r,index,r!==mesh,item.layout),item.layout,priority+(item.preload?2:0)));
    const first=samples(from,0);
    const second=from===to?first:samples(to,1);
    if(first.some(r=>!r)){
      // A moved or removed light must never be counted twice while rebaking.
      if(item.texture&&!item.probe&&mesh.keys.some(k=>k.mode==="baked"))detach(item);
      return;
    }
    const ready=second.every(Boolean);
    const mix=ready?weight:0;
    const key=[first.map(r=>r.key),ready?second.map(r=>r.key):"",mix,probe?mesh.center:""].join(";");
    if(key===item.applied)return;
    let data;
    if(sampled){
      const sample=records=>sampleIrradiance(mesh.center,p.spacing,records.slice(-8).map(r=>r.rgb.slice(3,6)));
      const light=sample(first);
      data=mix?blendLighting(light,sample(second),mix):light;
    }
    if(mapped){
      const local=data;
      data=new Float32Array(item.layout.width*item.layout.height*3);
      const a=first[0].rgb,b=ready?second[0].rgb:a;
      for(const [j,[pixel,index]] of item.layout.pixels.entries()){
        const k=mesh.keys[index]??mesh.keys[0];
        for(let channel=0;channel<3;channel++){
          const i=j*6+channel;
          const direct=k.mode==="baked"?a[i]*(1-mix)+b[i]*mix:0;
          const reflected=k.mode==="probe"?(local?.[channel]??0):a[i+3]*(1-mix)+b[i+3]*mix;
          data[pixel*3+channel]=direct+k.indirect*reflected;
        }
      }
    }
    publish(item,data,probe,p.blendFrames,key);
  }
  function reset(){
    for(const item of entries.values())detach(item);
    entries.clear();targets.clear();cache.reset();signature=null;meshes=[];textureBytes=0;
  }
  return {
    stream,
    update(full,tick=0){
      pass++;textureBytes=0;dropped=0;cache.begin();
      scan();
      const time=lightingInterval(p,tick);
      for(const item of [...entries.values()].sort((a,b)=>Number(a.preload)-Number(b.preload))){
        illuminate(item,time);
        advance(item);
      }
      for(const [key,r] of targets)if(r.last!==pass)targets.delete(key);
      cache.work(performance.now(),full);
      return time;
    },
    inspect:()=>({...cache.inspect(),generation,textureBytes,dropped,settling:[...entries.values()].filter(i=>i.moving).length,blending:[...entries.values()].filter(i=>i.remaining&&i.texture).length,
      samples:[...entries.values()].reduce((n,i)=>n+(i.displayed?.pixels.length??0),0),
      maps:[...entries.values()].filter(i=>i.texture&&!i.probe).length,
      probes:[...entries.values()].filter(i=>i.texture&&i.probe).length}),
    reset,dispose(){requested++;regions=[];reset();store?.close();return cells.dispose();}
  };
}
