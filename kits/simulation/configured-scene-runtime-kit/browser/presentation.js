import { frameSceneCamera } from "nexusengine/domains/camera";
import { rasterPixels } from "nexusengine/domains/authoring/publishing";
import { resolveAuthoringSurface } from "nexusengine/domains/authoring/material";
import * as T from "three";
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
    for(const panel of panels){
      const power=Math.pow(Math.max(0,direction.dot(panel.direction)),32);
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
function screenPass(renderer,profile) {
  const hdr=renderer.extensions.has("EXT_color_buffer_float");
  const active=id=>profile.passes.includes(id);
  if(!active("ambientOcclusion") && !active("bloom") && !active("colorGrade"))return null;
  const target=new T.WebGLRenderTarget(1,1,{
    type:hdr?T.HalfFloatType:T.UnsignedByteType,
    depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),
    samples:profile.antialias?Math.min(4,renderer.capabilities.maxSamples):0
  });
  const screen=new T.Scene(), lens=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  const uniforms={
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
      uniform sampler2D image,zBuffer;
      uniform vec2 pixel,clipRange;
      uniform vec3 gain,clearColor;
      uniform float ao,bloom,cutoff;
      varying vec2 coord;
      float distanceAt(float z){return clipRange.x*clipRange.y /
        (clipRange.y*(1.-z)+clipRange.x*z);}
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
    draw(scene,camera){
      renderer.getClearColor(uniforms.clearColor.value);
      renderer.getDrawingBufferSize(size);
      target.setSize(size.x,size.y);
      uniforms.pixel.value.set(1/size.x,1/size.y);
      uniforms.clipRange.value.set(camera.near,camera.far);
      const prior=renderer.getRenderTarget();
      try{renderer.setRenderTarget(target);renderer.render(scene,camera);}
      finally{renderer.setRenderTarget(prior);}
      renderer.render(screen,lens);
    },
    dispose(){target.dispose();material.dispose();geometry.dispose();}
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
    const color=rgb(light.color);
    const lamp=light.type==="directional"?new T.DirectionalLight(color,light.intensity):
      light.type==="spot"?new T.SpotLight(color,light.intensity,light.range??0,Math.PI/4):
      new T.PointLight(color,light.intensity,light.range??4,1.5);
    if(lamp.target){
      lamp.position.set(0,0,0);
      lamp.target.position.set(0,0,-1);
      owner.add(lamp.target);
    }else lamp.position.y=.3;
    owner.add(lamp);
  }
}

export function configureView(renderer,scene,settings) {
  const {quality,lights,background,fog}=settings;
  const pacing=createViewPacing(quality);
  const directional=[];
  let map,post;
  renderer.setPixelRatio(pacing.ratio());
  renderer.outputColorSpace=T.SRGBColorSpace;
  const clearColor=rgb(background);
  renderer.toneMapping={aces:T.ACESFilmicToneMapping,linear:T.LinearToneMapping,none:T.NoToneMapping}[quality.toneMapping];
  renderer.toneMappingExposure=quality.exposure;
  if(fog)scene.fog=new T.Fog(rgb(fog.color??background),fog.near??0,fog.far);
  renderer.shadowMap.enabled=quality.shadows;
  renderer.shadowMap.type=T.PCFShadowMap;
  for(const d of lights){
    const lamp=d.kind==="hemisphere"?new T.HemisphereLight(rgb(d.color),rgb(d.metadata.ground??"#000000"),d.intensity):
      d.kind==="ambient"?new T.AmbientLight(rgb(d.color),d.intensity):
      d.kind==="point"?new T.PointLight(rgb(d.color),d.intensity):new T.DirectionalLight(rgb(d.color),d.intensity);
    if(d.position)lamp.position.fromArray(d.position);
    if(lamp.isDirectionalLight){
      if(d.direction)lamp.position.fromArray(d.direction).negate();
      directional.push({lamp,offset:lamp.position.clone().normalize()});
      scene.add(lamp.target);
    }
    if(lamp.shadow && quality.shadows && d.castsShadow){
      lamp.castShadow=true;
      const side=Math.min(quality.shadowSize,renderer.capabilities.maxTextureSize);
      lamp.shadow.mapSize.set(side,side);
    }
    scene.add(lamp);
  }
  function fit(center,radius){
    const size=Math.max(0.01,radius);
    for(const {lamp,offset} of directional){
      lamp.target.position.copy(center);
      lamp.position.copy(center).addScaledVector(offset,3*size);
      if(!lamp.castShadow)continue;
      const camera=lamp.shadow.camera;
      Object.assign(camera,{left:-size,right:size,bottom:-size,top:size,near:0.01*size,far:6*size});
      camera.updateProjectionMatrix();
      lamp.shadow.normalBias=1.5*size/lamp.shadow.mapSize.x;
      lamp.shadow.bias=-0.00012;
    }
  }
  function release(){
    // The renderer recreates its clear state on restore. Save the current
    // color, including environment changes made after opening the scene.
    renderer.getClearColor(clearColor);
    scene.environment=null; map?.dispose(); map=null;
    post?.dispose();post=null;
    for(const child of scene.children)if(child.shadow){child.shadow.dispose();child.shadow.map=null;}
  }
  function setup(){
    renderer.setClearColor(clearColor);
    if(quality.environment>0){
      map=studioEnvironment(lights);
      scene.environment=map;
      scene.environmentIntensity=quality.environment;
    }
    post=screenPass(renderer,quality);
    pacing.reset();
  }
  setup();
  const canvas=renderer.domElement;
  canvas.addEventListener("webglcontextlost",release);
  canvas.addEventListener("webglcontextrestored",setup);
  return {
    fit,
    draw(camera){
      if(renderer.getContext().isContextLost())return;
      const ratio=pacing.ratio(performance.now());
      if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
      if(post)post.draw(scene,camera);
      else renderer.render(scene,camera);
    },
    dispose(){
      canvas.removeEventListener("webglcontextlost",release);
      canvas.removeEventListener("webglcontextrestored",setup);
      release();
    }
  };
}

// Both viewers consume the evaluated authoring mesh. Keep UV seams, authored
// normals, material groups and hard edges without a second triangulator.
export function meshGeometry(source) {
  const geo=new T.BufferGeometry();
  for(const [name,values,width] of [["position",source.positions,3],["normal",source.normals,3],
      ["uv",source.uvs,2],["tangent",source.tangents,4],["color",source.colors,4]]) {
    if(values?.length)geo.setAttribute(name,new T.Float32BufferAttribute(values,width));
  }
  if(source.indices?.length)geo.setIndex(Array.from(source.indices));
  if(!source.normals?.length)geo.computeVertexNormals();
  for(const g of source.groups??[])geo.addGroup(g.start,g.count,g.material);
  return geo;
}

const wraps={REPEAT:T.RepeatWrapping,CLAMP_TO_EDGE:T.ClampToEdgeWrapping,MIRRORED_REPEAT:T.MirroredRepeatWrapping};
export function surfaceLibrary(settings,images={}) {
  const textures=new Map(),surfaces=new Map();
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
  function surface(authored={},patch={},colors=false){
    const key=JSON.stringify([authored,patch,colors]);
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
    const mat=new T.MeshStandardMaterial(params);
    surfaces.set(key,mat);
    return mat;
  }
  return {surface,dispose(){
    for(const v of surfaces.values())v.dispose();
    for(const v of textures.values())v.dispose();
    textures.clear();surfaces.clear();
  }};
}
