import { displayColor } from "nexusengine/domains/render/pipeline/quality";
import { distantIllumination } from "nexusengine/domains/render/lighting";
import { createMaterialDescriptor } from 'nexusengine/domains/material';
import { normalizeResource, record } from './contracts.js';

const linear = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
function color(value) {
  if (value == null) return [1, 1, 1];
  if (Array.isArray(value) && value.length === 3) return value;
  if (typeof value === 'string' && /^#[\da-f]{6}$/i.test(value)) value = Number.parseInt(value.slice(1), 16);
  if (Number.isInteger(value) && value >= 0 && value <= 0xffffff) {
    return [16, 8, 0].map(shift => linear((value >> shift & 255) / 255));
  }
  throw TypeError('Material color requires linear RGB or an sRGB #rrggbb/0xrrggbb value');
}

// The Material domain remains the semantic owner. This adapter only translates a
// portable appearance into the explicitly supported execution subset.
export function materialResource(descriptor, options = {}) {
  record(options, ['alphaMode', 'alphaCutoff', 'shading', 'textureIds'], 'material translation');
  if (!descriptor || typeof descriptor !== 'object') throw TypeError('Material descriptor required');
  for (const field of ['shader', 'shaderId', 'program', 'vertexShader', 'fragmentShader']) {
    if (descriptor[field] != null) throw Error('Renderer-specific shaders require a compatible provider or an explicitly selected replacement material');
  }
  const m = createMaterialDescriptor(descriptor);
  const shading = options.shading ?? { standard: 'pbr', basic: 'unlit', unlit: 'unlit', toon: 'toon', reference: 'reference' }[m.kind];
  if (!shading) throw Error(`Unsupported Material kind: ${m.kind}`);
  if (m.clearcoat || m.clearcoatRoughness || m.transmission || m.ior != null || m.thickness != null || m.reflectionId ||
      m.environmentIntensity !== 1 || !m.depthTest || m.premultipliedAlpha || !['none', 'normal'].includes(m.blendMode)) {
    throw Error('Material requests features outside the shared rendering baseline');
  }
  if (m.uv.set !== 0 || m.uv.scale.some(v => v !== 1) || m.uv.offset.some(v => v !== 0) || m.uv.rotation !== 0 ||
      m.uv.wrapU !== 'repeat' || m.uv.wrapV !== 'repeat' || m.normalScale[0] !== m.normalScale[1]) {
    throw Error('Unsupported material UV or normal-scale configuration');
  }
  const data = { shading, tint: color(m.color), roughness: m.roughness ?? 0.5, metallic: m.metalness ?? 0,
    opacity: m.opacity, alphaMode: options.alphaMode ?? (m.transparent ? 'blend' : 'opaque'), normalStrength: m.normalScale[0] };
  if (options.alphaCutoff !== undefined) data.alphaCutoff = options.alphaCutoff;
  for (const [slot, ref] of Object.entries(m.textures)) {
    if (!ref) continue;
    if (!['baseColor', 'normal'].includes(slot) || ref.uvSet !== 0 || ref.channel !== 'rgba' || Object.keys(ref.sampler).length ||
        (slot === 'baseColor' ? ![null, 'srgb'].includes(ref.colorSpace) : ![null, 'linear'].includes(ref.colorSpace))) {
      throw Error(`Unsupported texture binding: ${slot}`);
    }
    data[slot === 'baseColor' ? 'colorTexture' : 'normalTexture'] = options.textureIds?.[ref.assetId] ?? ref.assetId;
  }
  return normalizeResource({ id: m.id, kind: 'material', data });
}

const display = v => v<=0.0031308?12.92*v:1.055*v**(1/2.4)-0.055;
// Authoring stores linear RGB. Only PBR consumes linear tints directly.
// Existing explicit reference and unlit tints stay in display space.
export function portableLighting(rig){
  const {profile,light,lights}=rig;
  const keys=lights.filter(d=>d.kind==="directional").sort((a,b)=>b.intensity-a.intensity);
  const key=keys[0];
  const source=key?.direction?.map(v=>-v)??key?.position??[0,1,0];
  const direction=rig.sun??source.map(v=>v/(Math.hypot(...source)||1));
  const fill=lights.filter(d=>d!==key);
  const luma=n=>distantIllumination(fill,n).reduce((a,b)=>a+b,0)/3;
  const sky=light?.ambient??luma([0,-1,0]);
  const top=light?.ambient??luma([0,1,0]);
  return {direction,color:light?[1,1,1]:color(key?.color),intensity:light?.intensity??key?.intensity??0,
    sky:sky+profile.environment*.16,skyGradient:Math.max(0,top-sky)+profile.environment*.35,
    shadows:profile.shadows && (light!=null || !!key?.castsShadow),
    softness:key?.shadowSoftness??profile.shadowSoftness,size:profile.shadowSize,
    gain:profile.gain,exposure:profile.toneMapping==="none"?1:profile.exposure,toneMapping:profile.toneMapping};
}

// View transforms are rigid world-to-eye matrices, in column-major order.
export function cameraPosition(matrix){
  return [0,4,8].map(i=>-matrix.slice(i,i+3).reduce((sum,value,k)=>sum+value*matrix[12+k],0));
}

export function portableTint(baseColor,shading) {
  const rgb=baseColor.slice(0,3);
  return shading==="pbr" ? rgb : rgb.map(display);
}
export function backgroundBytes(value) {
  return [...color(value).map(c=>Math.round(255*display(c))),255];
}

// Keep explicitly unlit tints exact. A reference light authored in the older
// display-RGB format remains exact until the author requests a color transform.
export function portableFaceColor(surface,bytes,normal,rig) {
  const base=(surface.tint??[1,1,1]).map((v,i)=>v*bytes[i]/255);
  if(surface.shading==="unlit")return base.map(v=>Math.min(v,1));
  const {profile,lights,light,sun}=rig;
  let radiance;
  if(light){
    const diffuse=light.ambient+light.intensity*Math.max(0,normal.reduce((s,v,i)=>s+v*sun[i],0));
    if(rig.reference && surface.shading!=="pbr" && surface.metallic==null && surface.roughness==null)return base.map(v=>Math.min(1,v*diffuse));
    radiance=[diffuse,diffuse,diffuse];
  }else radiance=distantIllumination(lights,normal);
  const metallic=surface.metallic??0,roughness=surface.roughness??0.5;
  const linearRgb=base.map((v,i)=>{
    const albedo=surface.shading==="pbr"?v:linear(Math.min(v,1));
    const diffuse=albedo*radiance[i]*(1-metallic);
    const reflection=albedo*metallic*radiance[i]*(1-0.75*roughness);
    const sky=profile.environment*(0.4+0.35*normal[1])*(1-roughness*0.65);
    return diffuse+reflection+sky*(0.04*(1-metallic)+v*metallic);
  });
  return displayColor(linearRgb,profile).map(display);
}

export function lightView(frame) {
  const light=frame.lighting;
  if(!light || !frame.commands.some(c=>c.surface))return {};
  const {direction:n,shadows,size,softness}=light;
  if(!shadows)return {lightDirection:n,shadowResolution:1};
  const min=[Infinity,Infinity,Infinity],max=min.map(v=>-v);
  for(const {vertices,position} of frame.commands){
    for(let i=0;i<vertices.length;i+=6)for(let k=0;k<3;k++){
      const x=vertices[i+k]+position[k];min[k]=Math.min(x,min[k]);max[k]=Math.max(x,max[k]);
    }
  }
  if(!Number.isFinite(min[0]))return {lightDirection:n,shadowResolution:1};
  const mid=min.map((v,i)=>(max[i]+v)/2);
  const radius=Math.max(.001,Math.hypot(...min.map((v,i)=>v-max[i]))*.51);
  const tangent=Math.abs(n[1])>.995?[n[1],-n[0],0]:[n[2],0,-n[0]];
  const right=tangent.map(v=>v/Math.hypot(...tangent));
  const up=n.map((_,i)=>n[(i+1)%3]*right[(i+2)%3]-n[(i+2)%3]*right[(i+1)%3]);
  const rows=[right,up,n.map(v=>-.5*v)].map(row=>row.map(v=>v/radius));
  const shift=rows.map((r,i)=>(i===2 ? .5 : 0)-r.reduce((s,x,k)=>s+x*mid[k],0));
  const shadowProjection=[...[0,1,2].flatMap(i=>[...rows.map(r=>r[i]),0]),...shift,1];
  return {lightDirection:n,shadowProjection,shadowResolution:shadows?size:1,
    shadowFilterRadius:Math.min(2,Math.round(softness)),shadowBias:.75/size};
}


// Fixed provider shader shared by WebGL2 and the Android OpenXR host.
// No program text comes from the document. Color maps are sRGB, normals linear.
export const surfaceShader=`
uniform vec3 eyePosition,lightVector,sunEnergy,colorGain;
uniform vec2 skyEnergy;
uniform float exposure;
uniform int tone;
uniform bool hasAlbedo,hasNormal;
uniform highp sampler2D albedoMap,normalMap;
in vec3 worldPoint,worldNormal,surfaceFactors,bakedLight;
in vec2 surfaceUV;

vec3 displayRGB(vec3 x){
  return mix(12.92*x,1.055*pow(max(x,vec3(0.)),vec3(1./2.4))-.055,step(vec3(.0031308),x));
}
vec3 mapDisplay(vec3 x){
  x*=colorGain*exposure;
  if(tone==2){
    vec3 v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*x/.6;
    v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.432951)+.238081);
    x=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v;
  }
  return clamp(x,0.,1.);
}
vec3 litSurface(vec3 pigment,float visibility){
  vec3 n=normalize(worldNormal);
  if(hasNormal){
    vec3 a=dFdx(worldPoint),b=dFdy(worldPoint);
    vec2 u=dFdx(surfaceUV),v=dFdy(surfaceUV);
    vec3 tangent=a*v.y-b*u.y;
    if(dot(tangent,tangent)>1e-12 && abs(u.x*v.y-v.x*u.y)>1e-12){
      vec3 t=normalize(tangent)*sign(u.x*v.y-v.x*u.y);
      vec3 bitangent=normalize(cross(n,t))*sign(u.x*v.y-v.x*u.y);
      vec3 bump=texture(normalMap,surfaceUV).xyz*2.-1.;
      n=normalize(n*bump.z+(t*bump.x+bitangent*bump.y)*surfaceFactors.z);
    }
  }
  if(hasAlbedo)pigment*=texture(albedoMap,surfaceUV).rgb;
  vec3 l=lightVector,v=normalize(eyePosition-worldPoint),h=normalize(v+l);
  float rough=max(.045,surfaceFactors.x),metal=surfaceFactors.y;
  float nl=max(dot(n,l),0.),nv=max(dot(n,v),.0001),nh=max(dot(n,h),0.),vh=max(dot(v,h),0.);
  float a2=rough*rough*rough*rough;
  float s=nh*nh*(a2-1.)+1.;
  float d=a2/max(3.14159*s*s,1e-9);
  float g=1./max((nv+sqrt(a2+(1.-a2)*nv*nv))*(nl+sqrt(a2+(1.-a2)*nl*nl)),.00001);
  vec3 f0=mix(vec3(.04),pigment,metal);
  vec3 f=f0+(1.-f0)*pow(1.-clamp(vh,0.,1.),5.);
  vec3 direct=((1.-f)*(1.-metal)*pigment/3.14159+d*g*f)*nl*sunEnergy*visibility;
  float sky=skyEnergy.x+skyEnergy.y*(n.y*.5+.5);
  vec3 r=reflect(-v,n);
  float env=skyEnergy.x+skyEnergy.y*(r.y*.5+.5);
  return mapDisplay(direct+(sky+bakedLight/3.14159)*pigment*(1.-metal)+f0*env*(1.-.6*rough));
}
`;

// Expand the shared indexed mesh once for providers using a triangle stream.
// The same local positions and attributes can be reused across eye views.
export function surfaceStream(command,{irradiance=false}={}) {
  const stride=irradiance?17:14;
  const {vertices,surface}=command;
  const data=new Float32Array(vertices.length/6*stride);
  for(let i=0,j=0,k=0;i<vertices.length;i+=6,j+=stride,k+=5){
    data.set(vertices.subarray(i,i+6),j);
    if(!surface){data[j+11]=-1;continue;}
    const {source,material,attributes}=surface;
    for(let c=0;c<3;c++)data[j+3+c]=(material.tint?.[c]??1)*linear(source.color[c]/255);
    data.set(attributes.subarray(k,k+5),j+6);
    data[j+11]=material.roughness??.5;
    data[j+12]=material.metallic??0;
    data[j+13]=material.normalStrength??1;
    if(irradiance&&surface.irradiance)data.set(surface.irradiance.subarray(i/2,i/2+3),j+14);
  }
  return data;
}
