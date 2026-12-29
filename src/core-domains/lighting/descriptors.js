export function createLightingDescriptor(config = {}) {
  return Object.freeze({
    id: config.id ?? "lighting",
    kind: config.kind ?? "directional",
    intensity: Number(config.intensity ?? 1),
    color: config.color ?? "#ffffff",
    position: config.position ?? null,
    direction: config.direction ?? null,
    castsShadow: config.castsShadow === true,
    metadata: Object.freeze({ ...(config.metadata ?? {}) })
  });
}

// Portable defaults can be replaced, including an explicitly unlit rig.
export function describeSceneLights(lights, weather = {}) {
  if(lights === undefined) {
    const overcast = Math.min(1,Math.max(0,weather.cloudiness ?? 0));
    lights = [
      {id:"key",color:"#ffe7cb",intensity:3.05*(1-overcast*0.74),position:[-4,6,3],castsShadow:true},
      {id:"rim",color:"#a1d6ff",intensity:1.28*(1-overcast*0.65),position:[3,3,-5]},
      {id:"sky",kind:"hemisphere",color:"#d6eaff",intensity:1.08+overcast*0.55,metadata:{ground:"#e7b68a"}}
    ];
  }
  if(!Array.isArray(lights)||lights.length>64)throw RangeError("Invalid scene lights");
  return lights.map(light=>{
    const d=createLightingDescriptor(light);
    const finiteVector=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
    if(d.kind==="area" && (!finiteVector(d.position)||!finiteVector(light.halfU)||!finiteVector(light.halfV)))
      throw TypeError("Area light needs a position and two half axes");
    if(d.kind==="spot" && (!d.direction || !d.position))throw TypeError("Spot light needs a position and direction");
    for(const key of ["range","shadowSoftness","innerAngle","outerAngle"])
      if(light[key]!=null && (!Number.isFinite(light[key]) || light[key]<0))throw RangeError("Invalid "+key);
    if((light.innerAngle??0)>(light.outerAngle??Math.PI/4) || (light.outerAngle??0)>Math.PI/2)
      throw RangeError("Invalid spot light cone");
    if(!["directional","hemisphere","ambient","point","area","spot"].includes(d.kind) ||
        (d.direction && (!Array.isArray(d.direction)||d.direction.length!==3||
          !d.direction.every(Number.isFinite)||!Math.hypot(...d.direction))) ||
        !Number.isFinite(d.intensity)||d.intensity<0 ||
        (d.position && (!Array.isArray(d.position)||d.position.length!==3||!d.position.every(Number.isFinite))))
      throw TypeError("Invalid light "+d.id);
    const params={};
    for(const key of ["range","shadowSoftness","innerAngle","outerAngle","halfU","halfV"])
      if(light[key]!=null)params[key]=light[key];
    return Object.freeze({...d,...params});
  });
}

// The assembly's local pose is shared by live scene objects and Build.
export function assemblyLamp(light) {
  const point=light.type==="point";
  const range=light.range??(point?4:0);
  return {id:light.id,kind:light.type,color:light.color,intensity:light.intensity,
    position:[0,point ? .3 : 0,0],target:point?null:[0,0,-1],castsShadow:false,
    ...(range>0&&{range}),...(light.type==="spot"&&{outerAngle:Math.PI/4,innerAngle:Math.PI/4})};
}

export function worldLamp({target,position,...lamp}) {
  const direction=target?.map((v,i)=>v-position[i]);
  const length=direction&&Math.hypot(...direction);
  return {...lamp,position:position.map(Math.fround),
    direction:length?direction.map(v=>Math.fround(v/length)):null};
}

// Presentation policy is portable data. Providers and storage are selected
// by the host. A scene with authored lights keeps its existing indirect default.
export function describeHybridLighting(value,quality) {
  const config=value===false?{enabled:false}:value===true||value===undefined?{}:value;
  function record(v){
    if(!v || typeof v!=="object" || Array.isArray(v))throw TypeError("Expected lighting settings");
    return v;
  }
  record(config);
  const limits={
    spacing:[2,.01,100000],reach:[12,.01,100000],budgetMs:[2,0,50],blendFrames:[8,0,600,true],
    samplesPerFrame:[512,1,16384,true],memoryBytes:[16*1024**2,0,512*1024**2,true],
    maxTriangles:[512,1,4096,true],settleFrames:[12,0,600,true],interval:[1,1,600,true],
    tileSize:[3,2,16,true],bounces:[3,0,8,true],convergence:[.001,0,1],
    period:[0,0,1e10],preloadRadius:[1,0,8,true]
  };
  const result={};
  for(const [key,[fallback,min,max,integer]] of Object.entries(limits)){
    const v=config[key]??fallback;
    if(!Number.isFinite(v)||v<min||v>max||(integer&&!Number.isInteger(v)))throw RangeError("Invalid lighting "+key);
    result[key]=v;
  }
  for(const key of ["enabled","cache","precompute"]){
    result[key]=config[key]??(key!=="precompute");
    if(typeof result[key]!=="boolean")throw TypeError("Invalid lighting "+key);
  }
  const overrides=v=>{
    record(v);
    if(v.mode!==undefined&&!["auto","realtime","baked","probe"].includes(v.mode))throw TypeError("Invalid lighting mode");
    if(v.indirect!==undefined&&(!Number.isFinite(v.indirect)||v.indirect<0||v.indirect>1))throw RangeError("Invalid indirect strength");
    const rule={};
    for(const name of ["mode","indirect","tileSize","adaptiveSampling"]){
      if(v[name]!==undefined)rule[name]=v[name];
    }
    if(rule.tileSize!==undefined){
      if(!Number.isInteger(rule.tileSize)||rule.tileSize<2||rule.tileSize>16)throw RangeError("Invalid chart tileSize");
      rule.adaptiveSampling??=false;
    }
    if(rule.adaptiveSampling!==undefined&&typeof rule.adaptiveSampling!=="boolean")
      throw TypeError("Invalid adaptiveSampling");
    return rule;
  };
  Object.assign(result,{mode:"auto",indirect:quality.indirect,adaptiveSampling:true},overrides(config));
  for(const group of ["nodes","materials","meshes"])
    result[group]=Object.fromEntries(Object.entries(record(config[group]??{})).map(([id,v])=>[id,overrides(v)]));
  const frames=config.keyframes??[];
  if(!Array.isArray(frames)||frames.length>32)throw RangeError("Invalid lighting keyframes");
  result.keyframes=frames.map((f,i)=>{
    if(!Number.isFinite(f.tick)||f.tick<0||(!i?f.tick!==0:f.tick<=frames[i-1].tick)||
       (result.period&&f.tick>=result.period))throw RangeError("Expected increasing lighting ticks starting at 0");
    if(f.weather?.cloudiness!==undefined&&!Number.isFinite(f.weather.cloudiness))throw TypeError("Invalid cloudiness");
    return {tick:f.tick,weather:f.weather??{},lights:f.lights};
  });
  return result;
}

export function lightingInterval({keyframes,period},tick) {
  if(!Number.isFinite(tick)||tick<0)throw RangeError("Expected lighting tick");
  if(!keyframes.length)return {from:0,to:0,weight:0};
  const time=period?tick%period:tick;
  const from=keyframes.findLastIndex(f=>f.tick<=time);
  const next=keyframes[from+1],to=next?from+1:period?0:from;
  return {from,to,weight:from===to?0:(time-keyframes[from].tick)/((next?.tick??period)-keyframes[from].tick)};
}
