import { describeSceneLights,describeHybridLighting } from 'nexusengine/domains/lighting';
import { describeSceneCamera, frameSceneCamera } from 'nexusengine/domains/camera';
import { resolveRenderProfile } from 'nexusengine/domains/render/pipeline/quality';
import { bakeLighting } from "nexusengine/domains/render/lighting";
import { backgroundBytes, portableFaceColor, portableTint, portableLighting } from './material.js';
import { portableMaterial } from './contracts.js';
import { xrMultiview } from 'nexusengine/domains/render/xr';
import { normalizeResource, normalizeDraw, finite, integer, text, record } from './contracts.js';

import { sampleParticles } from 'nexusengine/domains/simulation/particles';
import * as transformMath from 'nexusengine/domains/spatial/transform-math';

const zero=[0,0,0], white=[1,1,1];
function vector(value,n,label) {
  if (n===3 && value && Object.hasOwn(value,'x')) value=[value.x,value.y,value.z];
  if (!value || value.length!==n) throw TypeError('Invalid '+label);
  return Array.from(value,v=>finite(v,label,-1e10,1e10));
}
function unit(a) {
  const length=Math.hypot(...a);
  if(!length)throw TypeError('Degenerate lighting vector or triangle');
  return a.map(v=>v/length);
}
function surface(a,b,c) {
  const [x,y,z]=b.map((v,i)=>v-a[i]), [u,v,w]=c.map((e,i)=>e-a[i]);
  return unit([y*w-z*v,z*u-x*w,x*v-y*u]);
}
function affine(p,s) {
  const [x,y,z]=vector(s??white,3,'scale');
  return [x,0,0,0,0,y,0,0,0,0,z,0,...vector(p??zero,3,'position'),1];
}
function perspective(focal,aspect,near,far) {
  return [focal/aspect,0,0,0,0,focal,0,0,0,0,-(far+near)/(far-near),-1,0,0,-2*far*near/(far-near),0];
}
function resolveViews(camera,width,height,views) {
  const source=views??[{id:'desktop',viewport:[0,0,width,height],view:camera.view,
    projection:camera.projection??[camera.focal*height/width,0,0,0,0,camera.focal,0,0,0,0,-1.001,-1,0,0,-.02,0]}];
  const normalized=source.map(({eye,id,view,viewMatrix,projection,viewport:v,layer},i)=>({
    id:id??eye??'view-'+i,view:Array.from(viewMatrix??view),projection:Array.from(projection),
    viewport:v?.width!=null?[v.x,v.y,v.width,v.height]:v,layer:layer??0
  }));
  return xrMultiview(normalized,{views:source.length}).map((view,i)=>({
    ...view,depth:source[i].depth,target:source[i].target
  }));
}

// Resolve resources once. Each draw has one model transform and optional live
// translation. Packets contain no device handles apart from view destinations.
export function compileGraphicsScene(input,playback={}) {
  record(input,['resources','draws','camera','light','clear','particles','quality','exposure'],'graphics');
  if (!Array.isArray(input.resources)||!Array.isArray(input.draws))throw TypeError('Expected graphics resources and draws');
  const resources=new Map();
  for(const item of input.resources) {
    let resource=item;
    if(item?.kind==='material' && playback.material){
      const {baseColor,roughness,metallic}=playback.material;
      const defaults={};
      if(baseColor && item.data?.tint==null)defaults.tint=portableTint(baseColor,item.data?.shading);
      if(roughness!=null)defaults.roughness=roughness;
      if(metallic!=null)defaults.metallic=metallic;
      resource={...item,data:{...defaults,...item.data}};
    }
    const r=normalizeResource(resource);
    if(resources.has(r.id))throw Error('Duplicate graphics resource '+r.id);
    if(r.kind==='geometry')record(item.data,['positions','indices','color','normals','uvs','tangents','handedness','castsShadow','twoSidedShadow'],'portable geometry');
    else if(r.kind==='material') {
      portableMaterial(item.data);
    } else if(r.kind!=='texture')throw Error('Unsupported portable resource '+r.kind);
    resources.set(r.id,r);
  }
  for(const value of [input.quality,playback.quality])
    if(value!==undefined && (!value || typeof value!=="object" || Array.isArray(value)))throw TypeError("Invalid graphics quality");
  const authoredClear=input.clear==null ? null :
    vector(input.clear,4,'clear').map(v=>integer(v,'clear',0,255));
  const backgroundColor=authoredClear
    ? '#'+authoredClear.slice(0,3).map(v=>v.toString(16).padStart(2,'0')).join('')
    : playback.backgroundColor;
  const profile=resolveRenderProfile({...playback,backgroundColor,quality:{...playback.quality,...input.quality},
    exposure:input.exposure??playback.exposure});
  const lens=describeSceneCamera(playback);
  const clipping=playback.camera?.near!=null || playback.camera?.far!=null || playback.near!=null || playback.far!=null;
  const fixedView=input.camera?.view!=null || input.camera?.projection!=null;
  const defaultFocal=fixedView && playback.camera?.fov==null && playback.fov==null
    ? 1.9 : 1/Math.tan(lens.fov*Math.PI/360);
  const camera={view:affine(),focal:defaultFocal,...input.camera};
  record(camera,['view','projection','focal'],'camera');
  finite(camera.focal,'focal',.0001);
  const clear=authoredClear??backgroundBytes(profile.background);
  const lights=describeSceneLights(playback.lights,playback.weather);
  const light=input.light && {direction:[.3,1,.6],ambient:.4,intensity:.65,...input.light};
  if(light){
    record(light,['direction','ambient','intensity'],'light');
    finite(light.ambient,'ambient',0,1);finite(light.intensity,'intensity',0);
  }
  const rig={profile,lights,light,sun:light&&unit(vector(light.direction,3,'direction')),
    reference:input.exposure==null&&playback.exposure==null&&
      ![input.quality,playback.quality].some(q=>q?.gain || q?.toneMapping)};
  const lighting=portableLighting(rig);
  const limitations=[];
  if(profile.shadows)limitations.push("shadow maps");
  if(profile.ambientOcclusion)limitations.push("ambient occlusion");
  if(profile.bloom)limitations.push("bloom");
  if(profile.contactShadows)limitations.push("contact shadows");
  if(profile.screenSpaceReflections)limitations.push("screen-space reflections");
  if(profile.probeStrength && playback.probe!==false)limitations.push("reflection captures");
  if(lights.some(l=>["point","spot","area"].includes(l.kind)))limitations.push("local lights");
  if(playback.fog ?? (playback.weather?.visibility>0))limitations.push("fog");
  let sampleTicks=0;
  const particles=Object.entries(input.particles??{}).map(([name,settings])=>{
    record(settings,['definition','ticks'],'particle sample');
    if((sampleTicks+=integer(settings.ticks,'particle ticks',1))>10000)throw RangeError('Portable particle tick budget exceeded');
    const {frames}=sampleParticles({...settings,origin:zero},transformMath);
    return [name,frames.map(f=>f.particles.map(p=>p.position))];
  });
  const ids=new Set(), cache=new Map();
  let budget=0;
  const draws=input.draws.map(spec=>{
    record(spec,['id','geometryId','materialId','transform','position','scale','bind','environment','instances'],'scene draw');
    const id=text(spec.id,'id');
    if(ids.has(id))throw Error('Duplicate draw '+id);
    ids.add(id);
    if(spec.transform && (spec.scale||spec.position))throw Error('Ambiguous transform '+id);
    if(spec.bind!==undefined)text(spec.bind,'binding');
    if(spec.instances!==undefined)text(spec.instances,'instances');
    const draw=normalizeDraw({instanceId:id,geometryId:spec.geometryId,materialId:spec.materialId,
      transform:spec.transform??affine(spec.position,spec.scale)});
    const mesh=resources.get(draw.geometryId);
    if(mesh?.kind!=='geometry')throw Error('Missing geometry '+draw.geometryId);
    budget+=mesh.data.indices.length;
    if(budget>1_000_000)throw RangeError('Portable scene exceeds vertex budget');
    if(mesh.data.color[3]!==255)throw Error('Unsupported portable transparency');
    return {...spec,...draw};
  });
  function geometry(draw,m,materialId) {
    const key=JSON.stringify([draw.geometryId,materialId,...m.slice(0,12)]);
    if(cache.has(key))return cache.get(key);
    const source=resources.get(draw.geometryId).data;
    const {positions,indices,color,normals,uvs}=source;
    const material=resources.get(materialId);
    if(material?.kind!=='material')throw Error('Missing material '+materialId);
    const surfaceData=material.data;
    const vertices=[];
    const physical=surfaceData.shading==="pbr";
    const attributes=physical?new Float32Array(indices.length*5):null;
    const maps={};
    for(const slot of ["colorTexture","normalTexture"]){
      const id=surfaceData[slot];
      if(id==null)continue;
      const image=resources.get(id);
      if(image?.kind!=="texture" || !!image.data.normalMap!==(slot==="normalTexture"))
        throw Error("Missing or incompatible "+slot+" "+id);
      if(!uvs)throw TypeError("Textured geometry requires UVs");
      maps[slot]=image;
    }
    // Inverse transpose for authored normals under non-uniform scale.
    const x=m.slice(0,3),y=m.slice(4,7),z=m.slice(8,11);
    const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    const basis=[cross(y,z),cross(z,x),cross(x,y)];
    const sign=Math.sign(x.reduce((sum,v,i)=>sum+v*basis[0][i],0));
    for(let k=0;k<indices.length;k+=3){
      const tri=indices.slice(k,k+3).map(idx=>{
        const i=idx*3;
        return zero.map((_,j)=>m[j]*positions[i]+m[j+4]*positions[i+1]+m[j+8]*positions[i+2]);
      });
      const n=surface(...tri);
      const rgb=portableFaceColor(surfaceData,color,n,rig);
      for(let j=0;j<3;j++){
        vertices.push(...tri[j],...rgb);
        if(!physical)continue;
        const i=indices[k+j];
        const normal=normals?unit(zero.map((_,col)=>sign*basis.reduce((sum,b,row)=>sum+b[col]*normals[i*3+row],0))):n;
        attributes.set([...normal,uvs?.[i*2]??0,uvs?.[i*2+1]??0],(k+j)*5);
      }
    }
    const mesh=new Float32Array(vertices);
    if(!mesh.every(Number.isFinite))throw RangeError('Unrepresentable graphics vertex');
    if(cache.size>=256)cache.delete(cache.keys().next().value);
    const result={vertices:mesh};
    if(physical){
      if(!attributes.every(Number.isFinite))throw RangeError("Invalid portable normal or UV");
      result.surface={source,material:surfaceData,maps,attributes,transform:m.slice(0,12)};
    }
    cache.set(key,result);
    return result;
  }
  for(const draw of draws)geometry(draw,draw.transform,draw.materialId);
  // A portable draw stream has no persistent scene host. Carry stationary
  // PBR bounce in the vertex stream, shared by every view. Dynamic draws
  // retain realtime shading. Never reuse the bake after a static edit.
  const baked=new Map();
  const policy=describeHybridLighting(playback.lighting,profile);
  if(policy.enabled && playback.lighting && policy.memoryBytes>0){
    limitations.push("live lightmaps and moving irradiance probes","NexusGL and fixed-function lighting use the realtime fallback");
    const triangles=[],samples=[],targets=[];
    let overflow=false;
    const lamps=light?[{kind:"directional",direction:rig.sun.map(v=>-v),color:white,intensity:light.intensity,castsShadow:profile.shadows},
      {kind:"ambient",color:white,intensity:light.ambient}]:lights;
    outer:for(const draw of draws){
      if(draw.bind||draw.instances||draw.environment)continue;
      const result=geometry(draw,draw.transform,draw.materialId);
      if(!result.surface)continue;
      const {vertices,surface:{attributes,source,material}}=result;
      const rule={...policy,...policy.meshes[draw.geometryId],...policy.materials[draw.materialId],...policy.nodes[draw.id]};
      const start=samples.length,offset=draw.transform.slice(12,15);
      const point=i=>offset.map((x,j)=>x+vertices[i+j]);
      const albedo=(material.tint??white).map((v,i)=>v*(source.color[i]/255)*(1-(material.metallic??0)));
      for(let i=0;i<vertices.length;i+=18){
        if(triangles.length>=policy.maxTriangles || (samples.length+3)*24>policy.memoryBytes){overflow=true;break outer;}
        triangles.push({a:point(i),b:point(i+6),c:point(i+12),albedo,cast:source.castsShadow});
        if(rule.mode==="realtime"||!rule.indirect||!policy.bounces)continue;
        for(let j=0;j<3;j++){
          const k=(i/6+j)*5;
          samples.push({position:point(i+j*6),normal:Array.from(attributes.subarray(k,k+3)),direct:false});
        }
      }
      if(samples.length>start)targets.push({id:draw.id,result,start,end:samples.length,strength:rule.indirect});
    }
    if(overflow)limitations.push("portable lighting budget exceeded: realtime fallback");
    else if(samples.length){
      const values=bakeLighting({triangles,lights:lamps,samples,reach:policy.reach,shadows:profile.shadows,
        bounces:policy.bounces,convergence:policy.convergence});
      for(const {id,result,start,end,strength} of targets){
        const irradiance=new Float32Array(values.slice(start,end).flatMap(v=>v.indirect.map(c=>c*strength)));
        baked.set(id,{vertices:result.vertices.slice(),surface:{...result.surface,irradiance}});
      }
    }
  }
  function frame({outputs={},objects={},instances={},effects={},views,width=800,height=600,view,blend='opaque',frameId='scene'}={}) {
    const unchanged=Object.keys(objects).length===0&&blend==="opaque";
    const commands=[],live={...instances};
    for(const [name,track] of particles) {
      if(!Object.hasOwn(effects,name))continue;
      const {tick,origin}=effects[name];
      const offset=vector(origin??zero,3,'emitter');
      live[name]=(track[integer(tick,'particle tick')]??[]).map(p=>({position:p.map((v,i)=>v+offset[i])}));
    }
    let count=0;
    for(const draw of draws) {
      if(draw.environment && blend!=='opaque')continue;
      const bound=draw.bind?vector(outputs[draw.bind],3,draw.bind):zero;
      const changes=draw.instances?Object.hasOwn(live,draw.instances)?live[draw.instances]:[]:[Object.hasOwn(objects,draw.id)?objects[draw.id]:{}];
      for(const change of changes) {
        if(change.visible===false)continue;
        const m=change.transform?normalizeDraw({...pick(draw),transform:change.transform}).transform:
          change.scale?affine(draw.transform.slice(12,15),change.scale):draw.transform;
        const p=vector(change.position??bound,3,'translation').map((v,i)=>v+m[12+i]);
        const {vertices,surface}=(unchanged&&baked.get(draw.id))||geometry(draw,m,change.materialId??draw.materialId);
        count+=vertices.length/6;
        if(count>1_000_000)throw RangeError('Frame exceeds vertex budget');
        commands.push({id:draw.id,vertices,...(surface && {surface}),position:p,bind:draw.bind,environment:!!draw.environment});
      }
    }
    let desktop={...camera,view:view??camera.view};
    if(!views&&!view&&!fixedView&&count){
      // Use the initial assembled bounds. A moving actor should never pull
      // the default camera along, and tracked view matrices are authoritative.
      initialBounds??=measureBounds(commands);
      const {center,radius}=initialBounds;
      const fov=360*Math.atan(1/camera.focal)/Math.PI;
      const lensFrame=frameSceneCamera({...lens,fov},radius,width/height,{...playback,...playback.camera});
      const direction=unit(lens.view);
      const at=lens.center??center;
      const up=Math.abs(direction[1])>.999?[0,0,1]:[0,1,0];
      const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
      const right=unit(cross(up,direction)), vertical=cross(direction,right);
      const translation=v=>-at.reduce((s,x,i)=>s+x*v[i],0);
      const {distance,near,far}=lensFrame, f=camera.focal;
      desktop={view:[...zero.flatMap((_,i)=>[right[i],vertical[i],direction[i],0]),
          translation(right),translation(vertical),translation(direction)-distance,1],
        projection:perspective(f,width/height,near,far)};
    }else if(!views && !desktop.projection && clipping){
      desktop.projection=perspective(camera.focal,width/height,lens.near,lens.far);
    }
    return {frameId,commands,count,lighting,antialias:profile.antialias,clear:blend==='opaque'?clear.slice():[0,0,0,0],
      views:resolveViews(desktop,width,height,views)};
  }
  let initialBounds;
  return Object.freeze({frame,particles:new Map(particles),profile,limitations:Object.freeze(limitations)});
}

function measureBounds(commands) {
  const lo=[Infinity,Infinity,Infinity],hi=lo.map(v=>-v);
  for(const {vertices,position} of commands)for(let i=0;i<vertices.length;i+=6)
    for(let j=0;j<3;j++){
      const v=vertices[i+j]+position[j];
      lo[j]=Math.min(lo[j],v);
      hi[j]=Math.max(hi[j],v);
    }
  return {center:lo.map((v,i)=>(hi[i]+v)*0.5),radius:Math.hypot(...hi.map((v,i)=>v-lo[i]))*0.5};
}
function pick({geometryId,materialId}) { return {geometryId,materialId}; }
