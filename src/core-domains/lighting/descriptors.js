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
      {id:"key",color:"#ffe7cb",intensity:3.2*(1-overcast*0.74),position:[-4,6,3],castsShadow:true},
      {id:"rim",color:"#a1d6ff",intensity:1.65*(1-overcast*0.65),position:[3,3,-5]},
      {id:"sky",kind:"hemisphere",color:"#d6eaff",intensity:1.45+overcast*0.55,metadata:{ground:"#e7b68a"}}
    ];
  }
  if(!Array.isArray(lights)||lights.length>64)throw RangeError("Invalid scene lights");
  return lights.map(light=>{
    const d=createLightingDescriptor(light);
    if(!["directional","hemisphere","ambient","point"].includes(d.kind) ||
        (d.direction && (!Array.isArray(d.direction)||d.direction.length!==3||
          !d.direction.every(Number.isFinite)||!Math.hypot(...d.direction))) ||
        !Number.isFinite(d.intensity)||d.intensity<0 ||
        (d.position && (!Array.isArray(d.position)||d.position.length!==3||!d.position.every(Number.isFinite))))
      throw TypeError("Invalid light "+d.id);
    return d;
  });
}
