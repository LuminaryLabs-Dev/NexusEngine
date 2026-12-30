import * as T from "three";
import { diffuseBounce } from "nexusengine/domains/render/lighting";

// One reusable cube and filter workspace per view. Only the filtered maps
// survive per location. Budget for RGBA16F, depth and the extra roughness
// levels in Three's CubeUV layout, including the minimum 112-pixel strip.
function allocation(renderer,probe,low) {
  const budget=probe?.qualityBudget;
  if(!probe?.enabled || !budget.maximumUpdatesPerFrame || !budget.maximumGpuMilliseconds)return;
  const fixed=probe.position || probe.kind==="environment-probe" || probe.updateMode==="static";
  const count=probe.updateMode==="static"?1:Math.min(fixed?1:8,budget.maximumDynamicProbes);
  if(!count)return;
  const {width,height}=probe.resolution;
  const ceiling=Math.floor(Math.min(width,height,256,budget.maximumResolution,
    renderer.capabilities.maxCubemapSize,renderer.capabilities.maxTextureSize/4)/(budget.halfResolution?2:1));
  let side=low && ceiling>=32?Math.floor(ceiling/2):ceiling;
  for(;side>=16;side=Math.floor(side/2)){
    const filtered=96*side*Math.max(112,side),scratch=72*side*side+filtered;
    const slots=Math.min(count,Math.floor((budget.maximumMemoryBytes-scratch)/filtered));
    if(slots>0)return {side,slots,scratch,filtered};
  }
}

function surfaceStamp(m) {
  return [m.id,m.visible,m.opacity,...m.color.toArray(),...m.emissive.toArray(),
    m.emissiveIntensity,m.metalness,m.roughness,m.clearcoat,m.transmission,m.lightMapIntensity,
    ...[m.map,m.normalMap,m.roughnessMap,m.metalnessMap,m.emissiveMap,m.lightMap].map(t=>t&&[t.id,t.version])];
}

// Keep distant radiance and diffuse bounce independent of local captures.
// A receiver is never sampled through its own old reflection, even while
// another location is being refreshed.
export function sceneRadiance(renderer,scene,settings){
  const {probe,lights}=settings;
  let q=settings.quality;
  const bounce=q.indirect>0 && lights.length?new T.HemisphereLight(0,0,Math.PI*q.indirect):null;
  if(bounce)scene.add(bounce);
  const budget=probe?.qualityBudget,mode=probe?.updateMode;
  const center=new T.Vector3(),extent=new T.Vector3(),dark=new T.Color(0);
  const bound=new Set(),entries=new Map();
  let radius=1,map=null,layout,cube,filter,backgroundMix;
  let frame=0,last=-Infinity,captures=0,pending=0,round=0;
  function bind(m,texture=null){
    const intensity=m.userData.environmentIntensity??1;
    // A null map inherits scene.environment. Give explicit material overrides
    // their own binding so zero still suppresses the studio.
    const next=texture??(intensity===1?null:map);
    if(m.envMap!==next){m.envMap=next;m.needsUpdate=true;}
    m.envMapIntensity=intensity*(texture&&!map?q.probeStrength:q.environment);
  }
  function clear(){
    for(const m of bound)bind(m);
    bound.clear();
    for(const e of entries.values())e.target?.dispose();
    entries.clear();pending=0;last=-Infinity;
    if(backgroundMix){backgroundMix.material.dispose();backgroundMix.geometry.dispose();backgroundMix=null;}
    cube?.renderTarget.dispose();filter?.dispose();
    cube=filter=layout=null;
  }
  function prepare(reach){
    if(cube)return;
    const type=renderer.extensions.has("EXT_color_buffer_float")?T.HalfFloatType:T.UnsignedByteType;
    const target=new T.WebGLCubeRenderTarget(layout.side,{type,generateMipmaps:false,minFilter:T.LinearFilter});
    cube=new T.CubeCamera(Math.max(.001,reach*.0002),reach,target);
    filter=new T.PMREMGenerator(renderer);
    if(map && q.probeStrength<1){
      const {vertexShader,fragmentShader}=T.ShaderLib.equirect;
      backgroundMix=new T.Mesh(new T.BoxGeometry(1,1,1),new T.ShaderMaterial({
        vertexShader,fragmentShader,uniforms:{tEquirect:{value:map}},side:T.BackSide,
        depthTest:false,depthWrite:false,transparent:true,toneMapped:false,
        blending:T.CustomBlending,blendSrc:T.ConstantAlphaFactor,blendDst:T.OneMinusConstantAlphaFactor,
        blendAlpha:1-q.probeStrength
      }));
      backgroundMix.scale.setScalar(reach);
      backgroundMix.renderOrder=Infinity;
    }
  }
  function capture(entry){
    const {anchor,point}=entry;
    cube.position.copy(point);
    const mask=anchor.layers.mask;
    try{
      // Exclude the anchoring surface without hiding children or their lights.
      if(!probe.position && probe.kind==="local-probe")anchor.layers.mask=0;
      if(backgroundMix)backgroundMix.position.copy(point);
      renderer.shadowMap.needsUpdate=true;
      cube.update(renderer,scene);
      entry.target=filter.fromCubemap(cube.renderTarget.texture,entry.target);
      entry.last=frame;entry.captures++;captures++;
    }finally{anchor.layers.mask=mask;}
  }
  function refresh(queue,heights,reach){
    prepare(reach);
    const background=scene.background,auto=renderer.shadowMap.autoUpdate;
    const destination=renderer.getRenderTarget(),xr=renderer.xr.enabled;
    const face=renderer.getActiveCubeFace(),level=renderer.getActiveMipmapLevel();
    try{
      for(const m of bound)bind(m);
      // Fine screen derivatives can be singular on a small cube. Leave
      // authored normal maps intact and omit only generated height detail.
      for(const m of heights.keys()){m.bumpMap=null;m.needsUpdate=true;}
      scene.background=map??dark;
      if(backgroundMix)scene.add(backgroundMix);
      renderer.shadowMap.autoUpdate=false;
      const start=performance.now();
      for(const entry of queue.slice(0,budget.maximumUpdatesPerFrame)){
        capture(entry);
        entry.stamp=entry.next;entry.round=round;entry.dirty=false;
        // Cooperative submission budget. GPU work remains asynchronous.
        if(performance.now()-start>=budget.maximumGpuMilliseconds)break;
      }
    }finally{
      for(const [m,height] of heights){m.bumpMap=height;m.needsUpdate=true;}
      if(backgroundMix)scene.remove(backgroundMix);
      scene.background=background;
      renderer.shadowMap.autoUpdate=auto;
      renderer.xr.enabled=xr;
      renderer.setRenderTarget(destination,face,level);
    }
  }
  function update(full,force=false){
    frame++;
    const low=q.reflections==="auto"&&!full&&mode!=="static";
    const plan=q.probeStrength?allocation(renderer,probe,low):null;
    if(layout?.side!==plan?.side){clear();layout=plan;}
    const interval=(budget?.updateIntervalFrames??24)*(low?3:1);
    // While completing a batch, do not re-enqueue a moving location until
    // the next scheduled scan. A paused view must eventually go idle.
    if(force || mode==="every-frame" || (!pending && frame-last>=interval)){round++;last=frame;}
    else if(!pending)return;
    if(!layout&&!map&&!bounce)return;
    const surfaces=[],receivers=[],visible=new Set(),heights=new Map(),sources=[];
    const fixed=probe?.position || probe?.kind==="environment-probe";
    const reach=fixed?Math.max(1,radius*12):
      Math.max(.05,probe?.influenceRadius??Math.min(radius*2,settings.lighting?.reach??12));
    scene.updateMatrixWorld(true);
    scene.traverseVisible(obj=>{
      if(layout && obj.isLight && obj!==bounce){
        const stamp=[obj.id,obj.intensity,obj.distance,obj.angle,obj.penumbra,obj.castShadow,
          obj.color.toArray(),obj.groundColor?.toArray(),obj.matrixWorld.elements,obj.target?.matrixWorld.elements].join(",");
        const point=new T.Vector3().setFromMatrixPosition(obj.matrixWorld);
        sources.push({stamp,point,range:obj.distance});
      }
      if(!obj.isMesh || !obj.material)return;
      const materials=[].concat(obj.material).filter(m=>m?.isMeshStandardMaterial && m.visible);
      if(!materials.length)return;
      const geometry=obj.geometry;
      if(!geometry.boundingBox)geometry.computeBoundingBox();
      const box=geometry.boundingBox.clone().applyMatrix4(obj.matrixWorld);
      const point=box.getCenter(new T.Vector3());
      box.getSize(extent);
      const area=extent.x*extent.y+extent.z*(extent.x+extent.y);
      if(!(area>0))return;
      if(layout){
        const stamp=[obj.id,obj.matrixWorld.elements,geometry.id,geometry.attributes.position?.version,
          geometry.index?.version,obj.castShadow,obj.receiveShadow,materials.map(surfaceStamp)].join(",");
        sources.push({stamp,box});
      }
      const eligible=[];
      let gloss=0;
      for(const m of materials){
        if(m.userData.environmentIntensity==null)continue;
        if(m.bumpMap?.userData.generatedHeight)heights.set(m,m.bumpMap);
        if(m.userData.environmentIntensity!==1)visible.add(m);
        if(bounce && m.metalness<1)surfaces.push({position:point.toArray(),area,normal:[0,1,0],
          albedo:m.color.toArray(),metallic:m.metalness});
        if(!layout || m.userData.environmentIntensity===0 ||
           (probe.materialIds.length&&!probe.materialIds.includes(m.name)))continue;
        const weight=Math.max(m.metalness*(1-m.roughness),m.clearcoat??0,m.transmission??0,.28-m.roughness);
        if(weight<=0)continue;
        eligible.push(m);gloss=Math.max(gloss,weight);visible.add(m);
      }
      if(eligible.length)receivers.push({obj,point,score:area*gloss,materials:eligible});
    });
    if(bounce){
      bounce.groundColor.fromArray(diffuseBounce(lights,surfaces));
      bounce.color.copy(bounce.groundColor).multiplyScalar(.18);
    }
    for(const m of bound)if(!visible.has(m)){bind(m);bound.delete(m);}
    for(const m of visible)bound.add(m);
    const selected=[];
    receivers.sort((a,b)=>b.score-a.score);
    for(const {obj,point} of receivers){
      if(selected.length>=layout.slots)break;
      if(selected.some(e=>point.distanceToSquared(e.point)<=(reach*.5)**2))continue;
      const key=fixed||mode==="static"?probe:obj;
      let entry=entries.get(key);
      if(!entry){
        entry={captures:0,last:-Infinity};
        entries.set(key,entry);
      }
      if(!entry.target || mode!=="static"){
        entry.anchor=obj;
        entry.point=probe.position?new T.Vector3().fromArray(probe.position):fixed?center:point;
      }
      entry.materials=[];selected.push(entry);
    }
    for(const {point,materials} of receivers){
      const nearest=selected.reduce((a,b)=>point.distanceToSquared(a.point)<=point.distanceToSquared(b.point)?a:b);
      nearest.materials.push(...materials);
    }
    for(const [key,e] of entries)if(!selected.includes(e)){e.target?.dispose();entries.delete(key);}
    const queue=[];
    for(const e of selected){
      if(e.round===round || (mode==="static" && e.target))continue;
      const region=new T.Box3().setFromCenterAndSize(e.point,extent.setScalar(2*reach));
      const local=sources.filter(s=>s.box?region.intersectsBox(s.box):!s.range||region.distanceToPoint(s.point)<=s.range);
      e.next=[map?.id,e.point.toArray(),...local.map(s=>s.stamp)].join("|");
      e.dirty=!e.target || mode==="every-frame" || mode==="interval" || e.next!==e.stamp;
      if(e.dirty)queue.push(e);
      else e.round=round;
    }
    // New locations first, then the oldest dirty entry so an animated
    // receiver cannot monopolize the frame budget.
    queue.sort((a,b)=>a.last-b.last);
    if(queue.length)refresh(queue,heights,reach);
    pending=queue.filter(e=>e.dirty && (!e.target || mode!=="every-frame")).length;
    const assigned=new Set();
    for(const e of selected)for(const m of e.materials){
      bind(m,e.target?.texture);assigned.add(m);
    }
    for(const m of bound)if(!assigned.has(m))bind(m);
  }
  return {
    fit(at,r){clear();center.copy(at);radius=r;},
    environment(texture){
      map=texture??null;last=-Infinity;
      if(backgroundMix)backgroundMix.material.uniforms.tEquirect.value=map;
    },
    quality(value){q=value;last=-Infinity;if(!q.probeStrength)clear();},
    get pending(){return pending;},
    inspect(){
      const assignments=[...entries.values()].filter(e=>e.target).map(e=>({
        anchor:e.anchor.name,position:e.point.toArray(),materials:e.materials.map(m=>m.name),captures:e.captures
      }));
      return {mode:q.reflections,captures,cached:assignments.length,pending,
        resolution:cube?layout.side:0,bytes:cube?layout.scratch+layout.filtered*assignments.length:0,assignments};
    },
    update,reset:clear,
    dispose(){clear();if(bounce)scene.remove(bounce);}
  };
}
