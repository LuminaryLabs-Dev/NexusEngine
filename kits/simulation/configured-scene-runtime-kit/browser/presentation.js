import { hybridView } from "./hybrid.js";
import { assemblyLamp,lightingInterval } from "nexusengine/domains/lighting";
import { frameSceneCamera } from "nexusengine/domains/camera";
import { projectAuthoringPolygonUV } from "nexusengine/domains/authoring/uv";
import { rasterPixels } from "nexusengine/domains/authoring/publishing";
import { createMaterialDescriptor } from "nexusengine/domains/material";
import { resolveAuthoringSurface,compileAuthoringMaterialGraph } from "nexusengine/domains/authoring/material";
import * as T from "three";
import { areaLightSamples,diffuseBounce } from "nexusengine/domains/render/lighting";
import { createViewPacing } from "../../../render/graphics-language-kit/frame-pacing.js";

export const rgb = value => Array.isArray(value) ? new T.Color().fromArray(value) : new T.Color(value);

// A local linear radiance map. Three prefilters this for rough and polished
// surfaces. It never replaces the authored background or adds scene geometry.
function studioEnvironment(lights) {
  const width=128,height=64,texels=new Uint16Array(width*height*4);
  const panels=lights.filter(d=>d.kind==="directional").map(d=>({
    direction:new T.Vector3().fromArray(d.direction??d.position??[0,1,0]).normalize().multiplyScalar(d.direction?-1:1),
    color:rgb(d.color).multiplyScalar(d.intensity*2.5)
  }));
  const sky=new T.Color(0.76,0.86,1),ground=new T.Color(0.17,0.14,0.12);
  const direction=new T.Vector3(), color=new T.Color();
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const lat=Math.PI*((y+0.5)/height-0.5),lon=2*Math.PI*((x+0.5)/width-0.5);
    direction.set(Math.cos(lat)*Math.cos(lon),Math.sin(lat),Math.cos(lat)*Math.sin(lon));
    color.copy(ground).lerp(sky,0.5+0.5*direction.y);
    // Separate horizon, ceiling and dark flags so smooth metals reflect
    // broad shapes rather than a collection of small white highlights.
    color.multiplyScalar(.42+.44*Math.max(0,direction.y)+.26*Math.abs(direction.x));
    if(direction.y>.05 && direction.x<-.4 && Math.abs(direction.z)<.42)color.addScalar(1.8);
    for(const panel of panels){
      const power=Math.pow(Math.max(0,direction.dot(panel.direction)),16);
      color.r+=power*panel.color.r;color.g+=power*panel.color.g;color.b+=power*panel.color.b;
    }
    texels.set([color.r,color.g,color.b,1].map(T.DataUtils.toHalfFloat),4*(y*width+x));
  }
  const map=new T.DataTexture(texels,width,height,T.RGBAFormat,T.HalfFloatType);
  map.mapping=T.EquirectangularReflectionMapping;
  map.needsUpdate=true;
  return map;
}

// Lower the active postprocess graph to one full-screen draw. Color stays
// linear through occlusion, highlight diffusion and grading. No CPU readback.
function screenPass(renderer,profile,key) {
  const hdr=renderer.extensions.has("EXT_color_buffer_float");
  const active=id=>profile.passes.includes(id);
  const trace=active("screenSpaceReflection") || (key && active("contactShadow"));
  if(!active("ambientOcclusion") && !active("bloom") && !active("colorGrade") && !trace)return null;
  // Only the trace passes need surface orientation and reflectivity. The
  // original depth texture remains authoritative for masks and silhouettes.
  const surfaces=trace?new T.WebGLRenderTarget(1,1,{type:hdr?T.HalfFloatType:T.UnsignedByteType,minFilter:T.NearestFilter,magFilter:T.NearestFilter}):null;
  const override=trace?new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{reflectivity:{value:0},receiver:{value:0}},
    vertexShader:'varying vec3 n; void main(){n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec3 n; uniform float reflectivity,receiver; void main(){vec3 N=normalize(n);gl_FragColor=vec4(N.xy*.5+.5,reflectivity,receiver);}'
  }):null;
  if(override)override.onBeforeRender=(_renderer,_scene,_camera,_geometry,obj,group)=>{
    const m=Array.isArray(obj.material)?obj.material[group?.materialIndex??0]:obj.material;
    const gloss=m?.isMeshStandardMaterial && !m.transparent && m.visible && m.userData.environmentIntensity!==0
      ? (1-m.roughness)**2*(.14+.86*m.metalness)+(m.clearcoat??0)*.4 : 0;
    override.uniforms.reflectivity.value=gloss;
    override.uniforms.receiver.value=obj.receiveShadow && m?.visible?1:0;
    override.uniformsNeedUpdate=true;
  };
  const target=new T.WebGLRenderTarget(1,1,{
    type:hdr?T.HalfFloatType:T.UnsignedByteType,
    depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),
    samples:profile.antialias?Math.min(4,renderer.capabilities.maxSamples):0
  });
  const screen=new T.Scene(), lens=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  const uniforms={
    shape:{value:surfaces?.texture??null},sun:{value:new T.Vector3()},
    lensScale:{value:new T.Vector2()},contact:{value:0},reflection:{value:0},
    image:{value:target.texture},zBuffer:{value:target.depthTexture},
    pixel:{value:new T.Vector2()},clipRange:{value:new T.Vector2()},
    clearColor:{value:new T.Color()},gain:{value:new T.Vector3().fromArray(profile.gain)},
    ao:{value:profile.ambientOcclusion},bloom:{value:profile.bloom},cutoff:{value:hdr?1.05:0.82}
  };
  const material=new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 coord;
      void main(){coord=position.xy*0.5+0.5; gl_Position=vec4(position,1.0);}`,
    fragmentShader:`
      uniform sampler2D image,zBuffer,shape;
      uniform vec2 lensScale;
      uniform vec3 sun;
      uniform float contact,reflection;
      uniform vec2 pixel,clipRange;
      uniform vec3 gain,clearColor;
      uniform float ao,bloom,cutoff;
      varying vec2 coord;
      float distanceAt(float z){return clipRange.x*clipRange.y /
        (clipRange.y*(1.-z)+clipRange.x*z);}
      // Project a view-space ray into the existing depth buffer. Ignore
      // disocclusions and rays leaving the frame; probes supply the fallback.
      float traceDepth(vec3 start,vec3 ray,float stride,float thickness,out vec2 hit){
        vec3 p=start;
        hit=coord;
        float best=0.;
        for(int i=0;i<14;i++){
          p+=ray*stride;
          stride*=1.18;
          if(p.z>=-clipRange.x)break;
          vec2 uv=.5-.5*p.xy*lensScale/p.z;
          vec2 margins=min(uv,1.-uv);
          if(min(margins.x,margins.y)<=0.)break;
          float z=texture2D(zBuffer,uv).r;
          float delta=-p.z-distanceAt(z);
          float farSide=thickness+stride*.65;
          if(z<1. && delta>0. && delta<farSide){
            float weight=smoothstep(0.,farSide*.28,delta)*(1.-smoothstep(farSide*.64,farSide,delta));
            weight*=smoothstep(0.,.06,min(margins.x,margins.y))*(1.-float(i)/15.);
            if(weight>best){best=weight;hit=uv;}
          }
          if(best>=1.-float(i+1)/15.)break;
        }
        return best;
      }
      void main(){
        vec4 base=texture2D(image,coord);
        float z=texture2D(zBuffer,coord).r;
        float d=distanceAt(z);
        vec3 glow=vec3(0.);
        float occ=0.;
        for(int i=0;i<8;i++){
          float a=float(i)*2.399963;
          vec2 offset=vec2(cos(a),sin(a))*pixel*(1.5+float(i));
          if(ao>0. && z<1.){
            float delta=1.-distanceAt(texture2D(zBuffer,coord+offset).r)/d;
            occ+=smoothstep(0.002,0.018,delta)*(1.-smoothstep(0.03,0.16,delta));
          }
          if(bloom>0.)glow+=max(texture2D(image,coord+offset).rgb-vec3(cutoff),vec3(0.));
        }
        if(z<1. && (contact>0. || reflection>0.)){
          vec4 info=texture2D(shape,coord);
          vec2 xy=info.xy*2.-1.;
          vec3 N=normalize(vec3(xy,sqrt(max(0.,1.-dot(xy,xy)))));
          vec3 p=vec3((coord*2.-1.)*d/lensScale,-d);
          vec3 eye=normalize(p);
          float unit=max(pixel.x,pixel.y)*d;
          vec2 hit;
          if(contact>0. && info.w>.5 && dot(N,sun)>.05){
            float shade=traceDepth(p+N*unit,sun,unit*.62,d*.02,hit);
            base.rgb*=1.-contact*shade*smoothstep(.05,.3,dot(N,sun));
          }
          if(reflection>0. && info.z>.05){
            vec3 ray=reflect(eye,N);
            // Rays returning to the camera have no reliable depth behind
            // the visible surface. Fade to the probe before this horizon.
            float found=0.;
            if(ray.z<0.)found=traceDepth(p+N*unit*1.4,ray,unit*1.65,d*.024,hit)*smoothstep(0.,.48,-ray.z);
            float f=pow(1.-clamp(dot(-eye,N),0.,1.),5.);
            float energy=reflection*found*mix(info.z,1.,f)*smoothstep(.05,.24,info.z);
            if(energy>0.){
              vec2 tap=pixel*(1.25-info.z);
              vec3 color=texture2D(image,hit+tap).rgb+texture2D(image,hit-tap).rgb;
              tap.y=-tap.y;
              color+=texture2D(image,hit+tap).rgb+texture2D(image,hit-tap).rgb;
              base.rgb=mix(base.rgb,.25*color,energy);
            }
          }
        }
        gl_FragColor=vec4((base.rgb*(1.-ao*occ/8.)+glow*bloom/8.)*gain,base.a);
        #include <tonemapping_fragment>
        // Backgrounds are authored display colors. Keep sky pixels exact,
        // including black, while retaining transparent particles over them.
        if(z>=1. && distance(base.rgb,clearColor)<0.003)gl_FragColor.rgb=base.rgb+glow*bloom/8.;
        #include <colorspace_fragment>
      }`
  });
  const quad=new T.Mesh(geometry,material);quad.frustumCulled=false;screen.add(quad);
  const size=new T.Vector2();
  return {
    draw(scene,camera,full){
      renderer.getClearColor(uniforms.clearColor.value);
      renderer.getDrawingBufferSize(size);
      target.setSize(size.x,size.y);
      uniforms.pixel.value.set(1/size.x,1/size.y);
      uniforms.clipRange.value.set(camera.near,camera.far);
      const prior=renderer.getRenderTarget();
      uniforms.reflection.value=full?profile.screenSpaceReflections:0;
      uniforms.contact.value=key?profile.contactShadows:0;
      try{
        if(surfaces && (uniforms.reflection.value || uniforms.contact.value)){
          const projection=camera.projectionMatrix.elements;
          uniforms.lensScale.value.set(projection[0],projection[5]);
          camera.updateMatrixWorld();
          if(key)uniforms.sun.value.copy(key).transformDirection(camera.matrixWorldInverse);
          surfaces.setSize(size.x,size.y);
          const saved=scene.overrideMaterial;
          const shadowUpdate=renderer.shadowMap.autoUpdate;
          try{
            renderer.shadowMap.autoUpdate=false;
            scene.overrideMaterial=override;
            renderer.setRenderTarget(surfaces);
            renderer.render(scene,camera);
          }finally{scene.overrideMaterial=saved;renderer.shadowMap.autoUpdate=shadowUpdate;}
        }
        renderer.setRenderTarget(target);renderer.render(scene,camera);
      }
      finally{renderer.setRenderTarget(prior);}
      renderer.render(screen,lens);
    },
    dispose(){surfaces?.dispose();override?.dispose();target.dispose();material.dispose();geometry.dispose();}
  };
}

// A camera attached to an assembly node owns its pose, projection and clips.
// Assembly stores vertical field of view in radians. Three expects degrees.
export function fitSceneCamera(camera,lens,settings,center,radius) {
  const {distance,near,far}=frameSceneCamera(lens,radius,camera.aspect,{...settings,...settings.camera});
  if(lens.center)center.fromArray(lens.center);
  camera.position.fromArray(lens.view).normalize().multiplyScalar(distance).add(center);
  camera.near=near;camera.far=far;
  camera.lookAt(center);
  camera.updateProjectionMatrix();
}

export function applyAssemblyCamera(camera,lens,node) {
  if(!lens || !node)return false;
  node.getWorldPosition(camera.position);
  node.getWorldQuaternion(camera.quaternion);
  camera.fov=T.MathUtils.radToDeg(lens.yfov);
  camera.near=lens.near;camera.far=lens.far;
  camera.updateProjectionMatrix();
  return true;
}

export function attachAssemblyLights(assembly,nodes) {
  for(const light of assembly?.lights??[]){
    const owner=nodes.get(light.nodeId);
    if(!owner)continue;
    const d=assemblyLamp(light),color=rgb(d.color);
    const lamp=d.kind==="directional"?new T.DirectionalLight(color,d.intensity):
      d.kind==="spot"?new T.SpotLight(color,d.intensity,d.range??0,d.outerAngle):
      new T.PointLight(color,d.intensity,d.range,1.5);
    lamp.position.fromArray(d.position);
    if(d.target){
      lamp.target.position.fromArray(d.target);
      owner.add(lamp.target);
    }
    lamp.userData.assemblyLight=d;
    owner.add(lamp);
  }
}

// One bounded local capture, shared by eligible surfaces. Its capture
// always sees the distant environment, never the previous probe texture.
function sceneRadiance(renderer,scene,settings){
  const {quality:q,probe,lights}=settings;
  const bounce=q.indirect>0 && lights.length?new T.HemisphereLight(0,0,Math.PI*q.indirect):null;
  if(bounce)scene.add(bounce);
  const budget=probe?.qualityBudget;
  const enabled=probe?.enabled && budget.maximumUpdatesPerFrame>0 &&
    (probe.updateMode==="static" || budget.maximumDynamicProbes>0);
  const center=new T.Vector3(),box=new T.Box3(),point=new T.Vector3(),extent=new T.Vector3();
  let radius=1,target,cube,map,backgroundMix,frame=0,last=-Infinity,signature=null;
  const bound=new Set();
  const requested=enabled?Math.min(probe.resolution.width,probe.resolution.height)/(budget.halfResolution?2:1):0;
  const size=enabled?Math.floor(Math.min(requested,budget.maximumResolution,
    renderer.capabilities.maxCubemapSize,256,Math.sqrt(budget.maximumMemoryBytes/128))):0;
  function bind(m,tex){
    if(m.envMap!==tex){m.envMap=tex;m.needsUpdate=true;}
    m.envMapIntensity=q.environment*(m.userData.environmentIntensity??1);
    bound.add(m);
  }
  function measure(obj){
    if(!obj.geometry.boundingBox)obj.geometry.computeBoundingBox();
    box.copy(obj.geometry.boundingBox).applyMatrix4(obj.matrixWorld);
    box.getCenter(point);box.getSize(extent);
    return extent.x*extent.y+extent.z*(extent.x+extent.y);
  }
  function update(full){
    if(!map&&!bounce&&!enabled)return;
    const elapsed=frame++-last;
    const mode=probe?.updateMode;
    if(signature!==null && mode!=="every-frame" && elapsed<(budget?.updateIntervalFrames??24)*(full?1:3))return;
    const receivers=new Set(),heightMaps=new Map(),surfaces=[],state=[];
    let anchor,weight=0;
    scene.updateMatrixWorld(true);
    scene.traverseVisible(obj=>{
      if(obj.isLight && obj!==bounce)state.push(obj.id,obj.intensity,...obj.color.toArray(),...obj.matrixWorld.elements);
      if(!obj.isMesh || !obj.material)return;
      for(const m of Array.isArray(obj.material)?obj.material:[obj.material]){
        if(!m?.isMeshStandardMaterial || !m.visible || m.userData.environmentIntensity==null)continue;
        if(m.bumpMap?.userData.generatedHeight)heightMaps.set(m,m.bumpMap);
        const area=measure(obj);
        if(!(area>0))continue;
        state.push(obj.id,m.id,...obj.matrixWorld.elements,...m.color.toArray(),...m.emissive.toArray(),
          m.emissiveIntensity,m.metalness,m.roughness,m.map?.version);
        const diffuse=area*(1-m.metalness);
        if(bounce && diffuse>0)surfaces.push({position:point.toArray(),area,normal:[0,1,0],
          albedo:m.color.toArray(),metallic:m.metalness});
        const gloss=Math.max(m.metalness, m.clearcoat??0, m.transmission??0, .28-m.roughness);
        if(size>=16 && m.userData.environmentIntensity!==0 && gloss>0 &&
           (!probe.materialIds.length || probe.materialIds.includes(m.name))){
          receivers.add(m);
          const score=area*gloss;
          if(score>weight){anchor=obj;weight=score;}
        }else if(m.userData.environmentIntensity!==1 && map)bind(m,map);
      }
    });
    last=frame-1;
    const next=state.join(",");
    if(signature===next && mode!=="interval" && mode!=="every-frame")return;
    signature=next;
    if(bounce){
      const tint=diffuseBounce(lights,surfaces);
      bounce.groundColor.fromArray(tint);
      bounce.color.copy(bounce.groundColor).multiplyScalar(.18);
    }
    for(const m of bound)if(!receivers.has(m) && m.envMap===target?.texture)bind(m,map);
    if(!anchor)return;
    if(!target){
      const type=renderer.extensions.has("EXT_color_buffer_float")?T.HalfFloatType:T.UnsignedByteType;
      target=new T.WebGLCubeRenderTarget(size,{type,generateMipmaps:false,minFilter:T.LinearFilter});
      cube=new T.CubeCamera(Math.max(.001,radius*.002),Math.max(radius*12,1),target);
      // Mix local and distant radiance in the linear capture before Three
      // filters it by roughness. Probe strength must not scale the entire sky.
      if(map && q.probeStrength<1){
        const {vertexShader,fragmentShader}=T.ShaderLib.equirect;
        backgroundMix=new T.Mesh(new T.BoxGeometry(1,1,1),new T.ShaderMaterial({
          vertexShader,fragmentShader,uniforms:{tEquirect:{value:map}},side:T.BackSide,
          depthTest:false,depthWrite:false,transparent:true,toneMapped:false,
          blending:T.CustomBlending,blendSrc:T.ConstantAlphaFactor,blendDst:T.OneMinusConstantAlphaFactor,
          blendAlpha:1-q.probeStrength
        }));
        backgroundMix.scale.setScalar(Math.max(radius,.05));
        backgroundMix.renderOrder=Infinity;
      }
    }
    if(mode!=="static" || !target.texture.userData.captured){
      for(const m of bound)if(m.envMap===target.texture)bind(m,map);
      measure(anchor);
      if(probe.position)cube.position.fromArray(probe.position);
      else cube.position.copy(probe.kind==="environment-probe"?center:point);
      const background=scene.background,visible=anchor.visible,auto=renderer.shadowMap.autoUpdate;
      const destination=renderer.getRenderTarget();
      try{
        // A small cubemap cannot resolve fine height gradients. At grazing
        // angles their screen derivatives can be singular and poison an
        // entire filtered reflection. Keep the authored normal maps active.
        for(const m of heightMaps.keys()){m.bumpMap=null;m.needsUpdate=true;}
        if(!probe.position)anchor.visible=false;
        scene.background=map;
        if(backgroundMix){backgroundMix.position.copy(cube.position);scene.add(backgroundMix);}
        // Populate depth samplers before the first cube face, including
        // after context restoration. Share that map across the other faces.
        renderer.shadowMap.autoUpdate=false;
        renderer.shadowMap.needsUpdate=true;
        cube.update(renderer,scene);
        target.texture.userData.captured=true;
      }finally{
        for(const [m,height] of heightMaps){m.bumpMap=height;m.needsUpdate=true;}
        if(backgroundMix)scene.remove(backgroundMix);
        scene.background=background;anchor.visible=visible;
        renderer.shadowMap.autoUpdate=auto;
        renderer.setRenderTarget(destination);
      }
    }
    for(const m of receivers)bind(m,target.texture);
  }
  function reset(){
    for(const m of bound){m.envMap=null;m.needsUpdate=true;}
    bound.clear();
    if(backgroundMix){backgroundMix.material.dispose();backgroundMix.geometry.dispose();backgroundMix=null;}
    target?.dispose();target=cube=null;signature=null;last=-Infinity;
  }
  return {
    fit(at,r){reset();center.copy(at);radius=r;},
    environment(texture){
      for(const material of bound)if(material.envMap===map)bind(material,texture);
      if(backgroundMix)backgroundMix.material.uniforms.tEquirect.value=texture;
      map=texture;
      signature=null;
    },
    update,reset,
    dispose(){reset();if(bounce)scene.remove(bounce);}
  };
}

export function configureView(renderer,scene,settings) {
  const {quality,lights,background,fog}=settings;
  const pacing=createViewPacing(quality);
  const hybrid=hybridView(scene,settings);
  const lamps=[],directional=[],radiance=sceneRadiance(renderer,scene,hybrid?
    {...settings,quality:{...quality,indirect:0}}:settings);
  let map,post,lastCamera,disposed=false;
  renderer.setPixelRatio(pacing.ratio());
  renderer.outputColorSpace=T.SRGBColorSpace;
  const clearColor=rgb(background);
  renderer.toneMapping={aces:T.ACESFilmicToneMapping,linear:T.LinearToneMapping,none:T.NoToneMapping}[quality.toneMapping];
  renderer.toneMappingExposure=quality.exposure;
  if(fog)scene.fog=new T.Fog(rgb(fog.color??background),fog.near??0,fog.far);
  renderer.shadowMap.enabled=quality.shadows;
  renderer.shadowMap.type=T.PCFShadowMap;
  for(const light of lights)for(const d of light.kind==="area"?areaLightSamples(light):[light]){
    const angle=d.outerAngle??Math.PI/4;
    const lamp=d.kind==="hemisphere"?new T.HemisphereLight(rgb(d.color),rgb(d.metadata.ground??"#000000"),d.intensity):
      d.kind==="ambient"?new T.AmbientLight(rgb(d.color),d.intensity):
      d.kind==="point"?new T.PointLight(rgb(d.color),d.intensity,d.range??0):
      d.kind==="spot"?new T.SpotLight(rgb(d.color),d.intensity,d.range??0,light.kind==="area"?Math.PI/2:angle,
        light.kind==="area"?1:1-(d.innerAngle??0)/Math.max(angle,.0001)):
      new T.DirectionalLight(rgb(d.color),d.intensity);
    if(d.position)lamp.position.fromArray(d.position);
    if(lamp.isSpotLight){
      lamp.target.position.copy(lamp.position).add(new T.Vector3().fromArray(d.direction));
      scene.add(lamp.target);
    }
    if(lamp.isDirectionalLight){
      if(d.direction)lamp.position.fromArray(d.direction).negate();
      directional.push({lamp,offset:lamp.position.clone().normalize()});
      scene.add(lamp.target);
    }
    if(lamp.shadow && quality.shadows){
      lamp.castShadow=!!d.castsShadow;
      const side=Math.min(light.kind==="area"?quality.shadowSize/2:quality.shadowSize,renderer.capabilities.maxTextureSize);
      lamp.shadow.mapSize.set(side,side);
      lamp.shadow.radius=d.shadowSoftness??quality.shadowSoftness;
    }
    lamps.push(lamp);
    scene.add(lamp);
  }
  let rigSignature,skySignature,fitRadius,skyFrame=0;
  function refreshSky(force){
    if(!map)return;
    // The studio and reflections use the displayed directional rig. Limit
    // prefiltering while scrubbing, but refresh exact keyframes immediately.
    if(!force&&++skyFrame<(settings.probe?.qualityBudget.updateIntervalFrames??24))return;
    skyFrame=0;
    const sky=directional.map(({lamp,offset})=>({kind:"directional",position:offset.toArray(),
      intensity:lamp.intensity,color:lamp.color.toArray()}));
    const stamp=JSON.stringify(sky);
    if(stamp===skySignature)return;
    skySignature=stamp;
    const previous=map;
    scene.environment=map=studioEnvironment(sky);
    radiance.environment(map);
    previous.dispose();
  }
  function applyRig(tick){
    const {rigs=[],lighting}=settings;
    const {from,to,weight}=lightingInterval(lighting,tick);
    const revision=JSON.stringify([lights,from,to,weight]);
    if(revision===rigSignature)return;
    if(!rigs.length&&rigSignature===undefined){rigSignature=revision;return;}
    rigSignature=revision;
    const expand=rig=>rig.flatMap(l=>l.kind==="area"?areaLightSamples(l):[l]);
    const start=expand(rigs[from]??lights),end=expand(rigs[to]??lights);
    const v=(point,def)=>new T.Vector3().fromArray(point??def);
    const direction=d=>d.direction?v(d.direction).negate():v(d.position,[0,1,0]);
    const mix=(a,b)=>a*(1-weight)+b*weight;
    let refit=false;
    for(const [i,lamp] of lamps.entries()){
      const a=start[i],b=end[i];
      lamp.color.copy(rgb(a.color)).lerp(rgb(b.color),weight);
      lamp.intensity=mix(a.intensity,b.intensity);
      if(lamp.shadow && quality.shadows){
        const shadow=!!(weight<.5?a:b).castsShadow;
        if(lamp.castShadow!==shadow){lamp.castShadow=shadow;refit=true;}
        lamp.shadow.radius=mix(a.shadowSoftness??quality.shadowSoftness,b.shadowSoftness??quality.shadowSoftness);
      }
      if(lamp.isHemisphereLight)lamp.groundColor.copy(rgb(a.metadata.ground??0)).lerp(rgb(b.metadata.ground??0),weight);
      if(lamp.isDirectionalLight){
        const entry=directional.find(e=>e.lamp===lamp);
        const d=lamp.position.distanceTo(lamp.target.position)||1;
        entry.offset.copy(direction(a).normalize()).lerp(direction(b).normalize(),weight);
        if(!entry.offset.lengthSq())entry.offset.copy(direction(a));
        entry.offset.normalize();
        lamp.position.copy(lamp.target.position).addScaledVector(entry.offset,d);
        if(entry.sun){
          entry.sun.shadow.radius=lamp.shadow.radius;
          entry.sun.position.copy(entry.offset);
          entry.sun.intensity=lamp.intensity;entry.sun.color.copy(lamp.color);
        }
      }else if(lamp.isPointLight||lamp.isSpotLight){
        lamp.position.copy(v(a.position,[0,0,0])).lerp(v(b.position,[0,0,0]),weight);
        lamp.distance=mix(a.range??0,b.range??0);
        if(lamp.isSpotLight){
          const axis=v(a.direction).lerp(v(b.direction),weight);
          lamp.target.position.copy(lamp.position).add(axis.lengthSq()?axis:v(a.direction));
          lamp.angle=mix(a.halfU?Math.PI/2:a.outerAngle??Math.PI/4,b.halfU?Math.PI/2:b.outerAngle??Math.PI/4);
          lamp.penumbra=1-mix(a.halfU?0:a.innerAngle??0,b.halfU?0:b.innerAngle??0)/Math.max(lamp.angle,.0001);
        }
      }
    }
    refreshSky(!rigs.length||weight===0);
    const active=shadowKey();
    if(key!==active){
      key=active;post?.dispose();post=screenPass(renderer,quality,key);
    }
    if(refit&&fitRadius)chooseShadows(fitRadius);
  }
  const shadowKey=()=>directional.find(entry=>entry.lamp.castShadow && entry.lamp.intensity>0)?.offset;
  let key=shadowKey();
  // The optional Three provider supplies the atlas and frustum splitting.
  // Earlier peer versions keep their fitted directional shadow.
  let revision=0;
  async function chooseShadows(radius){
    const current=++revision;
    for(const entry of directional){
      const useCascades=entry.lamp.castShadow&&(quality.cascades===true || (quality.cascades==="auto" && radius>20));
      if(!useCascades){
        if(entry.sun){scene.remove(entry.sun);entry.sun.dispose();entry.sun=null;entry.lamp.visible=true;}
        continue;
      }
      if(entry.sun || Number(T.REVISION)<186)continue;
      const module="three/addons/lights/SunLight.js";
      let SunLight;
      try{({SunLight}=await import(module));}catch{continue;}
      if(disposed || current!==revision)return;
      const {lamp,offset}=entry, sun=new SunLight(lamp.color,lamp.intensity);
      sun.position.copy(offset);sun.castShadow=true;
      const side=Math.min(quality.shadowSize,Math.floor(renderer.capabilities.maxTextureSize/2));
      sun.shadow.mapSize.set(side,side);
      sun.shadow.radius=lamp.shadow.radius;
      sun.shadow.bias=lamp.shadow.bias;
      sun.shadow.normalBias=lamp.shadow.normalBias;
      lamp.visible=false;entry.sun=sun;scene.add(sun);
      if(lastCamera)draw(lastCamera);
    }
  }
  function fit(center,radius){
    const size=Math.max(0.01,radius);
    fitRadius=size;
    radiance.fit(center,size);
    for(const {lamp,offset} of directional){
      lamp.target.position.copy(center);
      lamp.position.copy(center).addScaledVector(offset,3*size);
      if(!quality.shadows)continue;
      const camera=lamp.shadow.camera;
      Object.assign(camera,{left:-size,right:size,bottom:-size,top:size,near:0.01*size,far:6*size});
      camera.updateProjectionMatrix();
      lamp.shadow.normalBias=1.5*size/lamp.shadow.mapSize.x;
      lamp.shadow.bias=-0.00012;
    }
    chooseShadows(size);
  }
  function release(){
    // The renderer recreates its clear state on restore. Save the current
    // color, including environment changes made after opening the scene.
    renderer.getClearColor(clearColor);
    hybrid?.reset();radiance.reset();scene.environment=null; map?.dispose(); map=null;
    post?.dispose();post=null;
    for(const child of scene.children)if(child.shadow){child.shadow.dispose();child.shadow.map=null;}
  }
  function setup(){
    rigSignature=skySignature=undefined;
    renderer.setClearColor(clearColor);
    if(quality.environment>0){
      map=studioEnvironment(lights);
      scene.environment=map;
      scene.environmentIntensity=quality.environment;
    }
    radiance.environment(map);
    post=screenPass(renderer,quality,key);
    pacing.reset();
  }
  setup();
  const canvas=renderer.domElement;
  canvas.addEventListener("webglcontextlost",release);
  canvas.addEventListener("webglcontextrestored",setup);
  let lightTick=0,continuation;
  // A paused still may need more presentation work. Yield to the caller's
  // own draw loop if present. Never advance a game tick to finish lighting.
  function continueLighting(){
    if(!hybrid)return;
    const {pending,blending,refresh,settling}=hybrid.inspect();
    if((pending&&settings.lighting.budgetMs)||blending||refresh||settling)continuation=requestAnimationFrame(()=>{
      continuation=requestAnimationFrame(()=>draw(lastCamera));
    });
  }
  function draw(camera,tick=lightTick){
    if(disposed || renderer.getContext().isContextLost())return;
    if(continuation)cancelAnimationFrame(continuation);
    lastCamera=camera;
    const ratio=pacing.ratio(performance.now());
    if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
    const full=ratio>=.8*Math.min(globalThis.devicePixelRatio||1,quality.pixelRatioLimit)*quality.renderScale;
    lightTick=tick;
    if(settings.lighting)applyRig(tick);
    hybrid?.update(full,tick);
    radiance.update(full);
    if(post)post.draw(scene,camera,full);
    else renderer.render(scene,camera);
    continueLighting();
  }
  return {
    fit,draw,hybrid,
    dispose(){
      disposed=true;
      if(continuation)cancelAnimationFrame(continuation);
      hybrid?.dispose();radiance.dispose();
      canvas.removeEventListener("webglcontextlost",release);
      canvas.removeEventListener("webglcontextrestored",setup);
      release();
    }
  };
}

// Both viewers consume the evaluated authoring mesh. Keep UV seams, authored
// normals, material groups and hard edges without a second triangulator.
export function meshGeometry(source) {
  let geo=new T.BufferGeometry();
  for(const [name,values,width] of [["position",source.positions,3],["normal",source.normals,3],
      ["uv",source.uvs,2],["tangent",source.tangents,4],["color",source.colors,4]]) {
    if(values?.length)geo.setAttribute(name,new T.Float32BufferAttribute(values,width));
  }
  if(source.indices?.length)geo.setIndex(Array.from(source.indices));
  if(!source.normals?.length)geo.computeVertexNormals();
  for(const g of source.groups??[])geo.addGroup(g.start,g.count,g.material);
  // The evaluated mesh has a zero-filled UV buffer when the author omitted
  // UVs. Generated graph and detail maps use a separate channel so authored
  // texture bindings and their coordinates remain untouched.
  const uv=geo.getAttribute("uv");
  if(uv && uv.array.some(v=>v!==0))geo.setAttribute("uv1",uv);
  else{
    if(geo.index && !geo.index.array.every((v,i)=>v===i))geo=geo.toNonIndexed();
    const position=geo.getAttribute("position"),coords=new Float32Array(position.count*2);
    const tri=new T.Triangle(),n=new T.Vector3(),center=new T.Vector3(),p=new T.Vector3();
    geo.computeBoundingBox();
    geo.boundingBox.getCenter(center);
    const normals=geo.getAttribute("normal");
    // Smooth, outward-facing surfaces benefit from continuous coordinates.
    // Flat or folded meshes retain the dominant plane of each face.
    let radial=!!source.normals?.length && position.count>3;
    for(let i=0;radial && i<position.count;i++){
      p.fromBufferAttribute(position,i).sub(center);
      radial=p.lengthSq()>1e-20 && p.normalize().dot(n.fromBufferAttribute(normals,i))>.8;
    }
    for(let i=0;i+2<position.count;i+=3){
      tri.setFromAttributeAndIndices(position,i,i+1,i+2);
      const points=[tri.a.toArray(),tri.b.toArray(),tri.c.toArray()];
      const projected=radial
        ? projectAuthoringPolygonUV(points.map(v=>p.fromArray(v).sub(center).toArray()),{method:"spherical"})
        : projectAuthoringPolygonUV(points,{method:"face",normal:tri.getNormal(n).toArray()});
      for(let j=0;j<3;j++)coords.set(projected[j],(i+j)*2);
    }
    geo.setAttribute("uv1",new T.BufferAttribute(coords,2));
  }
  return geo;
}

// Remove old WebGL disposal listeners on context loss. Re-upload the same
// CPU objects, including every bound material map, when drawing resumes.
export function releaseSceneResources(scene,resources=new Set()){
  scene.traverse(o=>{
    if(o.geometry)resources.add(o.geometry);
    for(const material of [].concat(o.material??[])){
      resources.add(material);
      for(const map of Object.values(material))if(map?.isTexture)resources.add(map);
    }
  });
  for(const r of resources)r.dispose();
}

const wraps={REPEAT:T.RepeatWrapping,CLAMP_TO_EDGE:T.ClampToEdgeWrapping,MIRRORED_REPEAT:T.MirroredRepeatWrapping};
export function surfaceLibrary(settings,images={}) {
  const textures=new Map(),surfaces=new Map();
  // Bake a shared, tileable detail field per seed. Cache separately from user
  // textures so that an authored sampler or normal map always takes priority.
  function bake(graph,seed){
    const key=JSON.stringify(["bake",graph,seed]);
    if(textures.has(key))return textures.get(key);
    const size=graph?128:64, data=new Uint8Array(size*size*4);
    const noise=scale=>compileAuthoringMaterialGraph({nodes:[{id:"field",type:"noise",
      seed,scale,a:[0,0,0,1],b:[1,1,1,1]}],output:"field"});
    const sample=graph?compileAuthoringMaterialGraph(graph):noise(9);
    const fine=graph?null:noise(29);
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const u=(x+.5)/size,v=(y+.5)/size;
      const p=sample(u,v);
      if(graph)data.set(p.map(c=>Math.round(255*T.MathUtils.clamp(c,0,1))),4*(y*size+x));
      else{
        const window=Math.min(1,Math.min(u,v,1-u,1-v)*16);
        const h=.5+window*(.55*p[0]+.45*fine(u,v)[0]-.5);
        data.set([Math.round(h*255),Math.round((.65+.35*h)*255),255,255],4*(y*size+x));
      }
    }
    const tex=new T.DataTexture(data,size,size);
    tex.channel=1;
    tex.wrapS=tex.wrapT=T.RepeatWrapping;
    tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
    tex.generateMipmaps=true;
    if(!graph){tex.repeat.set(4,4);tex.userData.generatedHeight=true;}
    tex.needsUpdate=true;textures.set(key,tex);
    return tex;
  }
  function texture(ref,color){
    const id=ref.imageId, source=Object.hasOwn(images,id)?images[id]:undefined;
    if(!source)return null;
    const key=JSON.stringify([ref,color]);
    if(!textures.has(key)){
      const {width,height}=source;
      if(!Number.isInteger(width)||width<1||!Number.isInteger(height)||height<1||width*height>16777216)
        throw RangeError("Invalid texture dimensions for "+id);
      const bytes=source.tiles?rasterPixels(source,color?"srgb":"linear").data:source.rgba;
      if(bytes?.length!==4*width*height)throw TypeError("Expected RGBA8 texture "+id);
      const map=new T.DataTexture(new Uint8Array(bytes),width,height);
      map.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;
      map.wrapS=wraps[ref.wrapS];map.wrapT=wraps[ref.wrapT];
      map.magFilter=ref.magFilter==="NEAREST"?T.NearestFilter:T.LinearFilter;
      map.minFilter=ref.minFilter==="NEAREST"?T.NearestFilter:T.LinearMipmapLinearFilter;
      map.generateMipmaps=map.minFilter===T.LinearMipmapLinearFilter;
      map.needsUpdate=true;textures.set(key,map);
    }
    return textures.get(key);
  }
  function surface(authored={},patch={},colors=false,id="",instance=""){
    const key=JSON.stringify([authored,patch,colors,id,instance]);
    if(surfaces.has(key))return surfaces.get(key);
    const m=resolveAuthoringSurface(settings.material,authored,patch);
    const masked=m.alphaMode==="MASK",alpha=m.baseColor[3];
    // Both the color and shadow passes use alphaTest. Fold the base alpha
    // into its threshold so a sample survives when sample * alpha >= cutoff.
    const params={color:rgb(m.baseColor),metalness:m.metallic,roughness:m.roughness,
      emissive:rgb(m.emissive),vertexColors:colors,side:m.doubleSided?T.DoubleSide:T.FrontSide,
      transparent:m.alphaMode==="BLEND",opacity:m.alphaMode==="BLEND"?alpha:1,
      visible:!masked || alpha>=m.alphaCutoff,
      alphaTest:masked && alpha>0 ? Math.min(1,m.alphaCutoff/alpha) : 0,
      normalScale:new T.Vector2(m.normalScale,m.normalScale),
      aoMapIntensity:m.occlusionStrength};
    for(const [slot,ref] of Object.entries(m.textures)){
      const map=texture(ref,slot==="baseColor"||slot==="emissive");
      if(!map)continue;
      if(slot==="baseColor")params.map=map;
      if(slot==="metallicRoughness")params.metalnessMap=params.roughnessMap=map;
      if(slot==="normal")params.normalMap=map;
      if(slot==="occlusion")params.aoMap=map;
      if(slot==="emissive")params.emissiveMap=map;
    }
    if(m.graph&&!params.map)params.map=bake(m.graph);
    const detail=m.detail??settings.quality?.surfaceDetail??0;
    if(detail && m.roughness>0 && (!params.roughnessMap || !params.normalMap)){
      const map=bake(null,m.detailSeed??settings.quality?.detailSeed??0);
      if(!params.normalMap && m.normalScale>0){
        params.bumpMap=map;
        params.bumpScale=.004*detail*m.normalScale;
      }
      if(!params.roughnessMap){
        // Keep the scalar intact. Adjust just the texture channel by strength.
        const key=JSON.stringify(["roughness",map.uuid,detail]);
        if(!textures.has(key)){
          const copy=new T.DataTexture(map.image.data.slice(),map.image.width,map.image.height);
          for(let i=1;i<copy.image.data.length;i+=4)
            copy.image.data[i]=Math.round(255-(255-copy.image.data[i])*detail);
          copy.channel=map.channel;
          copy.wrapS=copy.wrapT=T.RepeatWrapping;
          copy.repeat.copy(map.repeat);copy.magFilter=map.magFilter;copy.minFilter=map.minFilter;
          copy.generateMipmaps=true;copy.needsUpdate=true;
          textures.set(key,copy);
        }
        params.roughnessMap=textures.get(key);
      }
    }
    const p=createMaterialDescriptor({clearcoat:m.clearcoat,clearcoatRoughness:m.clearcoatRoughness,
      transmission:m.transmission,ior:m.ior,thickness:m.thickness,environmentIntensity:m.environmentIntensity});
    const physical=p.clearcoat>0 || p.transmission>0 || p.ior!=null || p.thickness!=null;
    const mat=physical?new T.MeshPhysicalMaterial({...params,clearcoat:p.clearcoat,clearcoatRoughness:p.clearcoatRoughness,
      transmission:p.transmission,ior:p.ior??1.5,thickness:p.thickness??0}):new T.MeshStandardMaterial(params);
    mat.name=id??"";
    mat.userData.environmentIntensity=p.environmentIntensity;
    mat.envMapIntensity=p.environmentIntensity;

    surfaces.set(key,mat);
    return mat;
  }
  return {surface,dispose(){
    for(const v of surfaces.values())v.dispose();
    for(const v of textures.values())v.dispose();
    textures.clear();surfaces.clear();
  }};
}
