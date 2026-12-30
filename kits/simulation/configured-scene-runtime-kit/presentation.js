import { describeSceneLights,describeHybridLighting,createReflectionDescriptor } from "nexusengine/domains/lighting";
import { describeSceneCamera } from "nexusengine/domains/camera";
import { normalizeAuthoringMaterial } from "nexusengine/domains/authoring/material";
import { resolveRenderProfile } from "nexusengine/domains/render/pipeline/quality";

// Resolve view data outside the simulation and its deterministic receipts.
export function resolveScenePresentation(settings={},quality=resolveRenderProfile(settings)) {
  const weather=settings.weather ?? {};
  const fog=settings.fog ?? (weather.visibility>0 ? {far:weather.visibility} : false);
  if(fog && (!Number.isFinite(fog.far) || !Number.isFinite(fog.near??0) ||
     (fog.near??0)<0 || fog.far<=(fog.near??0)))throw RangeError("Invalid scene fog");
  const source=settings.probe??{};
  if(source!==false && (!source || typeof source!=="object" || Array.isArray(source)))
    throw TypeError("Expected probe settings or false");
  // Retain the authored switches when a viewer starts in off mode. The
  // live quality choice belongs to the viewer, never to simulation state.
  const reflectionOverrides={probeStrength:settings.quality?.probeStrength,
    screenSpaceReflections:settings.quality?.screenSpaceReflections};
  const probe=source===false || [false,0].includes(reflectionOverrides.probeStrength) ? null : createReflectionDescriptor({
    kind:"local-probe",resolution:64,...source,
    qualityBudget:{updateIntervalFrames:24,...source.qualityBudget}
  });
  if(probe && !["environment-probe","local-probe"].includes(probe.kind))
    throw TypeError("Expected an environment or local probe");
  const lighting=describeHybridLighting(settings.lighting,quality);
  const lights=describeSceneLights(settings.lights,weather);
  const rigs=lighting.keyframes.map(f=>matchingLights(lights,describeSceneLights(f.lights??settings.lights,{...weather,...f.weather})));
  return {
    lighting,rigs,quality,probe,reflectionOverrides,camera:describeSceneCamera(settings), lights,
    material:normalizeAuthoringMaterial(settings.material??{}), fog,
    background:quality.background, exposure:quality.exposure, textures:settings.textures??{}
  };
}

export function matchingLights(lights,next) {
  if(next.length!==lights.length || next.some((l,i)=>l.id!==lights[i].id||l.kind!==lights[i].kind))
    throw TypeError("Expected the same live light IDs, kinds and order");
  return next;
}
