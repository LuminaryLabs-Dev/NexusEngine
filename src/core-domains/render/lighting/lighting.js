// Lighting samples are linear RGB. Descriptor hex colors are sRGB.
function scalar(x, max=Infinity) {
  if (!Number.isFinite(x) || x<0 || x>max) throw new RangeError("Invalid lighting scalar");
  return x;
}
function vec(v) {
  if (!Array.isArray(v) || v.length!==3 || !Array.from(v).every(Number.isFinite)) throw new TypeError("Expected finite vector");
  return v;
}
function unit(v) {
  const length = scalar(Math.hypot(...vec(v)));
  if (!length) throw new RangeError("Zero direction");
  return v.map(x=>x/length);
}
function dot(a,b) { return a.reduce((sum,x,i)=>sum+x*b[i],0); }
function delta(a,b) { return vec(a).map((x,i)=>x-b[i]); }
function color(value) {
  if(Number.isInteger(value)&&value>=0&&value<=0xffffff)value="#"+value.toString(16).padStart(6,"0");
  if (typeof value!=="string") return vec(value).map(x=>scalar(x));
  if (!/^#[a-f\d]{6}$/i.test(value)) throw new TypeError("Expected hex color");
  return value.slice(1).match(/../g).map(pair=>{
    const c = parseInt(pair,16)/255;
    return c<=0.04045 ? c/12.92 : ((c+0.055)/1.055)**2.4;
  });
}
function radiance(light,factor) {
  const power = scalar(light.intensity ?? 1)*scalar(factor);
  return color(light.color ?? "#ffffff").map(x=>scalar(x*power));
}
export function ambientLight(light) { return radiance(light,1); }
export function directionalLight(light,{normal}) {
  return radiance(light,Math.max(0,-dot(unit(normal),unit(light.direction))));
}
function local(light,{position,normal},cone) {
  const toLight = delta(light.position,vec(position)), d = scalar(Math.hypot(...toLight));
  const n = unit(normal);
  const range = light.range===undefined ? Infinity : scalar(light.range);
  if (!d || d>=range) return radiance(light,0);
  const l = unit(toLight);
  const weight = Math.max(0,dot(n,l)) * (1-(d/range)**2)**2 / (d*d);
  return radiance(light,weight*(cone ? cone(l) : 1));
}
export function pointLight(light,sample) { return local(light,sample); }
export function spotLight(light,sample) {
  const axis = unit(light.direction);
  const outer = scalar(light.outerAngle,Math.PI/2), inner = scalar(light.innerAngle ?? 0,outer);
  const a = Math.cos(inner), b = Math.cos(outer);
  return local(light,sample,l=>{
    const c = -dot(l,axis);
    return c>=a ? 1 : c<=b ? 0 : (c-b)/(a-b);
  });
}
export function areaLightSamples(light) {
  const u = vec(light.halfU), v = vec(light.halfV);
  const axis = unit([u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]);
  return [-.5,.5].flatMap(a=>[-.5,.5].map(b=>({
    ...light,kind:"spot",direction:axis,intensity:(light.intensity??1)/4,
    position:vec(light.position).map((x,i)=>x+a*u[i]+b*v[i])
  })));
}
export function areaLight(light,sample) {
  const total=[0,0,0];
  for(const source of areaLightSamples(light)){
    local(source,sample,l=>Math.max(0,-dot(source.direction,l))).forEach((v,i)=>total[i]+=v);
  }
  return total;
}

// A bounded single diffuse bounce. Reflectors contribute in proportion to
// illuminated area and diffuse albedo. Metals contribute no diffuse light.
export function diffuseBounce(lights,surfaces) {
  const color=[0,0,0];
  let weight=0;
  for(const {albedo,area,normal,position,metallic=0} of surfaces){
    const incoming=distantIllumination(lights,normal);
    for(const light of lights)if(["point","spot","area"].includes(light.kind)){
      const fn=sources.get(light.kind);
      fn(light.kind==="spot"?{outerAngle:Math.PI/4,...light}:light,{normal,position}).forEach((v,i)=>incoming[i]+=v/Math.PI);
    }
    const w=Math.max(0,area);
    for(let i=0;i<3;i++)color[i]+=incoming[i]*albedo[i]*(1-metallic)*w;
    weight+=w;
  }
  return color.map(v=>weight?Math.min(2,v/weight):0);
}
const sources = new Map(Object.entries({ambient:ambientLight,directional:directionalLight,point:pointLight,spot:spotLight,area:areaLight}));
export function lightBinding(parameterSet,lights,sample,exposure=1) {
  const base = parameterSet.parameters.find(p=>p.slotId==="baseColor")?.value;
  if (!Array.isArray(base) || base.length!==4) throw new TypeError("Expected Material baseColor");
  const rgb = color(base.slice(0,3));
  const sum = [0,0,0];
  for (const light of lights) {
    const evaluate = sources.get(light.kind);
    if (!evaluate) throw new TypeError("Unknown light kind");
    const visibility = light.castsShadow ? scalar(light.visibility ?? 1,1) : 1;
    evaluate(light,sample).forEach((x,i)=>sum[i]+=x*visibility);
  }
  return [...rgb.map((x,i)=>scalar(x*sum[i]*scalar(exposure))),scalar(base[3],1)];
}
export function lightCulling(lights,{center,radius}) {
  vec(center);
  scalar(radius);
  return lights.filter(light=>{
    if (light.kind==="hemisphere") return true;
    if (!sources.has(light.kind)) throw new TypeError("Unknown light kind");
    if (["ambient","directional"].includes(light.kind) || light.range===undefined) return true;
    const extra = light.kind==="area" ? Math.hypot(...vec(light.halfU))+Math.hypot(...vec(light.halfV)) : 0;
    return Math.hypot(...delta(light.position??[0,0,0],center)) <= scalar(light.range)+radius+extra;
  }).map(light=>light.id);
}
export function lightCluster(lights,volumes) { return volumes.map(v=>lightCulling(lights,v)); }
export function shadowCaster(objects) { return objects.filter(o=>o.castsShadow===true && o.enabled!==false).map(o=>o.id); }
export function shadowMap({width,height,depths},u,v,depth,bias=0) {
  if (![width,height].every(x=>Number.isSafeInteger(x) && x>0) || depths.length!==width*height)
    throw new RangeError("Invalid shadow map");
  const index = (x,n)=>Math.min(n-1,Math.floor(scalar(x,1)*n));
  const stored = depths[index(v,height)*width+index(u,width)];
  return scalar(depth,1)-scalar(bias)<=scalar(stored,1) ? 1 : 0;
}
export function cascadedShadow(splits,distance) {
  scalar(distance);
  let previous = 0, index = -1;
  for (const [i,end] of splits.entries()) {
    if (scalar(end)<=previous) throw new RangeError("Unordered splits");
    if (index<0 && distance<=end) index = i;
    previous = end;
  }
  return index;
}
export function contactShadow(trace,thickness) {
  scalar(thickness);
  let visible = 1;
  for (const {ray,scene} of trace) {
    const gap = scalar(ray,1)-scalar(scene,1);
    if (gap>0 && gap<=thickness) visible = 0;
  }
  return visible;
}

// The portable triangle stream carries one display color per face. Sample
// distant light in world space and fold sky and ground into a diffuse term.
export function distantIllumination(lights,normal) {
  const n=unit(normal), total=[0,0,0];
  for(const lamp of lights) {
    let light;
    if(lamp.kind==="hemisphere"){
      const sky=ambientLight(lamp);
      const ground=ambientLight({...lamp,color:lamp.metadata?.ground??"#000000"});
      light=sky.map((v,i)=>ground[i]+(v-ground[i])*(n[1]+1)*0.5);
    } else if(lamp.kind==="ambient")light=ambientLight(lamp);
    else if(lamp.kind==="directional")light=directionalLight({...lamp,
      direction:lamp.direction??(lamp.position??[0,1,0]).map(v=>-v)},{normal:n});
    else continue;
    for(let i=0;i<3;i++)total[i]+=light[i]/Math.PI;
  }
  return total;
}
