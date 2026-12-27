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
export function describeSceneLights(lights = [
  {id:"key",color:"#ffe6c1",intensity:3.5,position:[-4,6,2]},
  {id:"rim",color:"#50e6ff",intensity:1.8,position:[2,3,-6]},
  {id:"sky",kind:"hemisphere",color:"#cceaff",intensity:2,metadata:{ground:"#ffc188"}}
]) {
  if(!Array.isArray(lights)||lights.length>64)throw RangeError("Invalid scene lights");
  return lights.map(light=>{
    const d=createLightingDescriptor(light);
    if(!["directional","hemisphere","ambient","point"].includes(d.kind) ||
        !Number.isFinite(d.intensity)||d.intensity<0 ||
        (d.position && (!Array.isArray(d.position)||d.position.length!==3||!d.position.every(Number.isFinite))))
      throw TypeError("Invalid light "+d.id);
    return d;
  });
}
