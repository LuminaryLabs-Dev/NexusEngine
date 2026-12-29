// World-space samples in linear RGB. Only incident light is stored. The
// receiver's material is evaluated once, at draw time.
import {ambientLight,directionalLight,pointLight,spotLight,areaLightSamples} from "./lighting.js";

const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function vector(v) {
  if(!Array.isArray(v)||v.length!==3||!v.every(Number.isFinite))throw TypeError("Invalid irradiance vector");
  return v;
}
function normalized(v) {
  const size=Math.hypot(...vector(v));
  if(!size)throw RangeError("Expected nonzero irradiance direction");
  return v.map(x=>x/size);
}
function positive(v) {
  if(!Number.isFinite(v)||v<=0)throw RangeError("Invalid lighting extent");
  return v;
}
function unit(x) {
  if(!Number.isFinite(x)||x<0||x>1)throw RangeError("Expected lighting weight in [0,1]");
  return x;
}
export function blendLighting(a,b,weight) {
  vector(b);unit(weight);
  return vector(a).map((v,i)=>v*(1-weight)+b[i]*weight);
}

// Trilinear weights use the world origin even when a neighbouring cell unloads.
export function probeCorners(position,spacing) {
  positive(spacing);
  const grid=vector(position).map(v=>v/spacing), base=grid.map(Math.floor);
  return Array.from({length:8},(_,k)=>{
    let weight=1;
    const point=base.map((v,i)=>{
      const f=grid[i]-v,high=(k>>i)&1;
      weight*=high?f:1-f;
      return (v+high)*spacing;
    });
    return {position:point,weight};
  });
}
export function sampleIrradiance(position,spacing,values) {
  if(values?.length!==8)throw RangeError("Expected eight probe samples");
  const total=[0,0,0];
  for(const [i,corner] of probeCorners(position,spacing).entries()){
    vector(values[i]).forEach((v,j)=>total[j]+=v*corner.weight);
  }
  return total;
}

// Two-sided ray/triangle visibility. Both endpoints are open so a surface
// cannot occlude itself or its own outgoing light.
// The input order keeps adjacent facets together. A short bounds test
// skips whole groups on the many short rays used by diffuse transfer.
function shadowGroups(faces) {
  const groups=[];
  for(let i=0;i<faces.length;i+=8){
    const block=faces.slice(i,i+8).filter(f=>f.cast);
    if(!block.length)continue;
    const lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x);
    for(const {a,u,v} of block)for(let j=0;j<3;j++){
      lo[j]=Math.min(lo[j],a[j],a[j]+u[j],a[j]+v[j]);
      hi[j]=Math.max(hi[j],a[j],a[j]+u[j],a[j]+v[j]);
    }
    groups.push({lo,hi,block});
  }
  return groups;
}
function occluded(origin,dir,end,groups) {
  outer:for(const {lo,hi,block} of groups){
    let near=0,far=end;
    for(let i=0;i<3;i++){
      if(!dir[i]){
        if(origin[i]<lo[i]||origin[i]>hi[i])continue outer;
        continue;
      }
      const t0=(lo[i]-origin[i])/dir[i],t1=(hi[i]-origin[i])/dir[i];
      near=Math.max(near,Math.min(t0,t1));
      far=Math.min(far,Math.max(t0,t1));
      if(near>far+1e-8)continue outer;
    }
    if(intersects(origin,dir,end,block))return true;
  }
  return false;
}
function intersects(origin,dir,end,faces) {
  // Hot path for every occlusion ray. Keep intersection intermediates
  // scalar to avoid allocating temporary vectors for each triangle.
  const dx=dir[0],dy=dir[1],dz=dir[2];
  for(const face of faces){
    if(face.cast===false)continue;
    const {a,u,v}=face;
    const hx=dy*v[2]-dz*v[1],hy=dz*v[0]-dx*v[2],hz=dx*v[1]-dy*v[0];
    const det=u[0]*hx+u[1]*hy+u[2]*hz;
    if(Math.abs(det)<1e-10)continue;
    const x=origin[0]-a[0],y=origin[1]-a[1],z=origin[2]-a[2];
    const s=(x*hx+y*hy+z*hz)/det;
    if(s<0||s>1)continue;
    const qx=y*u[2]-z*u[1],qy=z*u[0]-x*u[2],qz=x*u[1]-y*u[0];
    const b=(dx*qx+dy*qy+dz*qz)/det;
    if(b<0||s+b>1)continue;
    const distance=(v[0]*qx+v[1]*qy+v[2]*qz)/det;
    if(distance>1e-4 && distance<end-1e-4)return true;
  }
  return false;
}
function incident(position,normal,lights,faces,shadows,reach) {
  const total=[0,0,0],sample={position,normal};
  for(const light of lights){
    let rgb;
    if(light.kind==="hemisphere"){
      rgb=blendLighting(ambientLight({...light,color:light.metadata?.ground??"#000000"}),
        ambientLight(light),Math.max(0,Math.min(1,(normal[1]+1)/2)));
    }else if(light.kind==="ambient")rgb=ambientLight(light);
    else{
      const directional=light.kind==="directional";
      const delta=directional ? light.direction?.map(v=>-v)??light.position??[0,1,0] : sub(vector(light.position),position);
      const distance=Math.hypot(...delta);
      if(!distance||dot(normal,delta)<=0)continue;
      const dir=delta.map(v=>v/distance);
      if(shadows&&light.castsShadow&&occluded(position,dir,directional?reach:Math.min(reach,distance),faces))continue;
      if(directional)rgb=directionalLight({...light,direction:dir.map(v=>-v)},sample);
      else if(light.kind==="point")rgb=pointLight(light,sample);
      else if(light.kind==="spot")rgb=spotLight({...light,outerAngle:light.outerAngle??Math.PI/4},sample);
      else throw TypeError("Unsupported light kind");
    }
    for(let i=0;i<3;i++)total[i]+=rgb[i];
  }
  return total;
}

export function prepareLightField({triangles=[],lights=[],reach=12,shadows=true,bounces=1,convergence=.001}) {
  positive(reach);
  if(!Number.isInteger(bounces)||bounces<0||bounces>8)throw RangeError("Expected 0 to 8 diffuse bounces");
  unit(convergence);
  if(!Array.isArray(triangles)||triangles.length>4096||!Array.isArray(lights)||lights.length>128)
    throw RangeError("Partition lighting into smaller regions");
  const lamps=lights.flatMap(l=>{
    if(l.kind==="area")return areaLightSamples(l).map(s=>({...s,outerAngle:Math.PI/2,innerAngle:0}));
    if(l.kind==="point"&&!l.position)return [{...l,position:[0,0,0]}];
    return [l];
  });
  const faces=[];
  for(const {a,b,c,albedo=[1,1,1],emission=[0,0,0],cast=true,normal} of triangles){
    const u=sub(vector(b),vector(a)),v=sub(vector(c),a);
    const n=cross(u,v),area=Math.hypot(...n)/2;
    if(area<1e-10)continue;
    const center=a.map((x,i)=>(x+b[i]+c[i])/3);
    faces.push({a,u,v,area,center,normal:normalized(normal??n),cast,
      albedo:vector(albedo).map(x=>Math.max(0,Math.min(1,x))),emission:vector(emission)});
  }
  return {faces,lights:lamps,reach,shadows,bounces,convergence,groups:shadows?shadowGroups(faces):[]};
}

// This separate pass can be scheduled in small batches. Diffuse reflectors
// are lit by the scene, never by their previous cached result.
export function illuminateFaces(field,start=0,end=field.faces.length) {
  const {faces,lights,reach,shadows}=field;
  for(let i=start;i<Math.min(end,faces.length);i++){
    const f=faces[i],incoming=incident(f.center,f.normal,lights,field.groups,shadows,reach);
    f.delta=f.radiance=incoming.map((x,k)=>f.emission[k]+x*f.albedo[k]/Math.PI);
  }
  return field;
}

// Integrate projected solid angle once per pair. The total cannot exceed
// the cosine-weighted hemisphere. Reuse the normalized weights across passes.
function transfer(field,position,n,receive,channel,links,receiver) {
  const {faces,reach,shadows,groups}=field;
  const rgb=[0,0,0],dir=[0,0,0];
  let sum=0;
  for(let i=0;i<faces.length;i++){
    const f=faces[i],p=f.center;
    const x=p[0]-position[0],y=p[1]-position[1],z=p[2]-position[2];
    const d2=x*x+y*y+z*z;
    if(d2<1e-9||d2>=reach*reach)continue;
    const d=Math.sqrt(d2);
    dir[0]=x/d;dir[1]=y/d;dir[2]=z/d;
    const out=-dot(dir,f.normal),into=n?dot(n,dir):.25;
    if(out<=0||into<=0)continue;
    const w=into*out*f.area/(d2+f.area/Math.PI)*(1-d/reach)**2;
    if(w<1e-6)continue;
    if(shadows&&receive){
      // The open segment is symmetric. Cache visibility only, since the
      // area and attenuation weights differ in the reverse direction.
      const pairs=receiver===undefined?null:field.visibility;
      const slot=pairs?Math.max(receiver,i)*faces.length+Math.min(receiver,i):0;
      let hit=pairs?.[slot];
      if(!hit){
        hit=occluded(position,dir,d,groups)?2:1;
        if(pairs)pairs[slot]=hit;
      }
      if(hit===2)continue;
    }
    if(links)links.push(i,w);
    sum+=w;
    const v=f[channel];
    for(let k=0;k<3;k++)rgb[k]+=v[k]*w;
  }
  const scale=sum>Math.PI?Math.PI/sum:1;
  if(links)for(let j=1;j<links.length;j+=2)links[j]*=scale;
  return rgb.map(v=>v*scale);
}
function reflected(field,f,index) {
  const rgb=[0,0,0];
  if(f.links){
    for(let i=0;i<f.links.length;i+=2){
      const delta=field.faces[f.links[i]].delta,w=f.links[i+1];
      for(let j=0;j<3;j++)rgb[j]+=delta[j]*w;
    }
    return rgb;
  }
  // Bound scratch memory for unusually large explicit regions.
  if(field.bounces>2&&field.faces.length<=512)f.links=[];
  return transfer(field,f.center,f.normal,true,"delta",f.links,index);
}
export function evaluateLightField(field,samples) {
  const {lights,reach,shadows,groups,bounces}=field;
  return samples.map(({position,normal,receive=true,direct=true})=>{
    vector(position);
    const n=normal?normalized(normal):null;
    return {
      direct:n&&direct?incident(position,n,lights,groups,shadows&&receive,reach):[0,0,0],
      indirect:bounces?transfer(field,position,n,receive,"radiance"):[0,0,0]
    };
  });
}

// The same iterator drives offline, Compute and time-sliced CPU work.
// Only the previous pass crosses the surface. Direct light and emission
// enter once. Commit after every receiver sees the same immutable pass.
export function* lightingBatches(request,batchSize=8) {
  const {samples}=request;
  if(!Array.isArray(samples)||samples.length>65536||!Number.isInteger(batchSize)||batchSize<1)
    throw RangeError("Invalid light sample batch");
  const field=prepareLightField(request),{faces,bounces,convergence}=field;
  if(bounces)for(let i=0;i<faces.length;i+=batchSize){
    illuminateFaces(field,i,i+batchSize);
    yield;
  }
  if(field.shadows&&bounces>1&&faces.length<=512)
    field.visibility=new Uint8Array(faces.length**2);
  for(let depth=1;depth<bounces;depth++){
    let peak=0;
    for(let i=0;i<faces.length;i++){
      const f=faces[i];
      f.next=reflected(field,f,i).map((v,k)=>v*f.albedo[k]/Math.PI);
      peak=Math.max(peak,...f.next);
      if((i+1)%batchSize===0)yield;
    }
    for(const f of faces){
      f.delta=f.next;
      f.radiance=f.radiance.map((v,k)=>v+f.delta[k]);
    }
    yield;
    if(peak<=convergence)break;
  }
  const values=[];
  for(let start=0;start<samples.length;start+=batchSize){
    values.push(...evaluateLightField(field,samples.slice(start,start+batchSize)));
    yield;
  }
  return values;
}
export function bakeLighting(request) {
  const batches=lightingBatches(request);
  let result;
  do{result=batches.next();}while(!result.done);
  return result.value;
}
