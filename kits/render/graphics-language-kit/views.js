import { CAPABILITIES, normalizeDraw } from './contracts.js';

const installed=new WeakMap();
// Portable tints describe display RGB. Undo NexusGL's exposure-one display
// curve for unlit values so presentation does not darken them a second time.
function radiance(byte) {
  const value=byte/255;
  const linear=value<=.04045?value/12.92:((value+.055)/1.055)**2.4;
  return linear/Math.max(1e-5,1-linear);
}
// A NexusGL draw has one material. Batch faces sharing a flat tint and reuse
// the same local geometry when objects move or several instances share it.
function batches(vertices,id) {
  const groups=new Map();
  for(let i=0;i<vertices.length;i+=18){
    const color=Array.from(vertices.slice(i+3,i+6),c=>Math.round(255*c));
    const key=color.join();
    if(!groups.has(key))groups.set(key,{color:[...color,255],positions:[]});
    const group=groups.get(key);
    for(let j=i;j<i+18;j+=6)group.positions.push(...vertices.subarray(j,j+3));
  }
  return Array.from(groups.values(),({positions,color},i)=>{
    const name=id+'-'+i;
    const mesh={id:name,kind:'geometry',data:{positions,castsShadow:false}};
    const material={id:name+'-tint',kind:'material',data:{shading:'unlit',tint:color.slice(0,3).map(radiance)}};
    return [mesh,material];
  });
}
export async function renderGraphicsViews(session,frame) {
  await session.ready;
  const previous=installed.get(session), meshes=new Map(), draws=[];
  const revision=session.getState().resourceRevision;
  let serial=previous?.serial??0;
  for(const {vertices,position} of frame.commands) {
    if(!meshes.has(vertices))meshes.set(vertices,previous?.meshes.get(vertices)??batches(vertices,'portable-'+(serial++)));
    for(const [mesh,material] of meshes.get(vertices)) {
      const transform=[1,0,0,0,0,1,0,0,0,0,1,0,...position,1];
      draws.push(normalizeDraw({geometryId:mesh.id,materialId:material.id,transform,instanceId:'face-'+draws.length}));
    }
  }
  const resources=[...meshes.values()].flat(2);
  const owned=new Set(resources.map(r=>r.id));
  if(!previous || previous.meshes.size!==meshes.size || [...meshes.keys()].some(v=>!previous.meshes.has(v)) ||
    previous.revision!==revision){
    const snapshot=session.getSnapshot();
    const retained=snapshot.resources.filter(r=>!previous?.owned.has(r.id));
    await session.loadSnapshot({...snapshot,resources:retained.concat(resources)});
    installed.set(session,{meshes,owned,serial,revision:session.getState().resourceRevision});
  }
  const results=[];
  for(const view of frame.views) {
    if(view.depth||view.target!=null)throw Error('NexusGL uses independent RGBA targets without device depth');
    const [,,width,height]=view.viewport;
    const projection=view.viewProjection.slice();
    for(let i=2;i<16;i+=4)projection[i]=(projection[i]+projection[i+1])*.5;
    // Keep device dimensions and the already mapped display tints intact.
    const sampleScale=frame.antialias && width*height*4<=CAPABILITIES.maxPixels &&
      Math.max(width,height)*2<=CAPABILITIES.maxDimension ? 2 : 1;
    await session.render({frame:{frameId:frame.frameId+'-'+view.id,width,height,clear:frame.clear,
      view:{projection,exposure:1,sampleScale}},draws});
    results.push({id:view.id,layer:view.layer,viewport:view.viewport,...session.capture()});
  }
  return results;
}
