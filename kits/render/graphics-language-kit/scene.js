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
export function compileGraphicsScene(input) {
  record(input,['resources','draws','camera','light','clear','particles'],'graphics');
  if (!Array.isArray(input.resources)||!Array.isArray(input.draws))throw TypeError('Expected graphics resources and draws');
  const resources=new Map();
  for(const item of input.resources) {
    const r=normalizeResource(item);
    if(resources.has(r.id))throw Error('Duplicate graphics resource '+r.id);
    if(r.kind==='geometry')record(item.data,['positions','indices','color'],'portable geometry');
    else if(r.kind==='material') {
      record(item.data,['shading','tint'],'portable material');
      if(!['reference','unlit'].includes(r.data.shading??'reference'))throw Error('Unsupported portable shading');
    } else throw Error('Unsupported portable resource '+r.kind);
    resources.set(r.id,r);
  }
  const camera={view:affine(),focal:1.9,...input.camera};
  record(camera,['view','projection','focal'],'camera');
  finite(camera.focal,'focal',.0001);
  const clear=vector(input.clear??[0,0,0,255],4,'clear').map(v=>integer(v,'clear',0,255));
  const light={direction:[.3,1,.6],ambient:.4,intensity:.65,...input.light};
  record(light,['direction','ambient','intensity'],'light');
  const sun=unit(vector(light.direction,3,'direction'));
  finite(light.ambient,'ambient',0,1);finite(light.intensity,'intensity',0);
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
    const {positions,indices,color}=resources.get(draw.geometryId).data;
    const material=resources.get(materialId);
    if(material?.kind!=='material')throw Error('Missing material '+materialId);
    const {tint=white,shading}=material.data;
    const vertices=[];
    for(let k=0;k<indices.length;k+=3){
      const tri=indices.slice(k,k+3).map(idx=>{
        const i=idx*3;
        return zero.map((_,j)=>m[j]*positions[i]+m[j+4]*positions[i+1]+m[j+8]*positions[i+2]);
      });
      const n=surface(...tri);
      const l=shading==='unlit'?1:light.ambient+light.intensity*Math.max(0,n.reduce((sum,v,i)=>sum+v*sun[i],0));
      const rgb=tint.map((v,i)=>Math.min(1,l*v*color[i]/255));
      for(const p of tri)vertices.push(...p,...rgb);
    }
    const mesh=new Float32Array(vertices);
    if(!mesh.every(Number.isFinite))throw RangeError('Unrepresentable graphics vertex');
    if(cache.size>=256)cache.delete(cache.keys().next().value);
    cache.set(key,mesh);
    return mesh;
  }
  for(const draw of draws)geometry(draw,draw.transform,draw.materialId);
  function frame({outputs={},objects={},instances={},effects={},views,width=800,height=600,view,blend='opaque',frameId='scene'}={}) {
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
        const vertices=geometry(draw,m,change.materialId??draw.materialId);
        count+=vertices.length/6;
        if(count>1_000_000)throw RangeError('Frame exceeds vertex budget');
        commands.push({id:draw.id,vertices,position:p,bind:draw.bind,environment:!!draw.environment});
      }
    }
    return {frameId,commands,count,clear:blend==='opaque'?clear.slice():[0,0,0,0],
      views:resolveViews({...camera,view:view??camera.view},width,height,views)};
  }
  return Object.freeze({frame,particles:new Map(particles)});
}
function pick({geometryId,materialId}) { return {geometryId,materialId}; }
