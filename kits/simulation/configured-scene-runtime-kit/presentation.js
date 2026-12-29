import { describeSceneLights } from "nexusengine/domains/lighting";
import { describeSceneCamera } from "nexusengine/domains/camera";
import { normalizeAuthoringMaterial } from "nexusengine/domains/authoring/material";
import { resolveRenderProfile } from "nexusengine/domains/render/pipeline/quality";

// Resolve view data outside the simulation and its deterministic receipts.
export function resolveScenePresentation(settings={},quality=resolveRenderProfile(settings)) {
  const weather=settings.weather ?? {};
  const fog=settings.fog ?? (weather.visibility>0 ? {far:weather.visibility} : false);
  if(fog && (!Number.isFinite(fog.far) || !Number.isFinite(fog.near??0) ||
     (fog.near??0)<0 || fog.far<=(fog.near??0)))throw RangeError("Invalid scene fog");
  return {
    quality, camera:describeSceneCamera(settings), lights:describeSceneLights(settings.lights,weather),
    material:normalizeAuthoringMaterial(settings.material??{}), fog,
    background:quality.background, exposure:quality.exposure, textures:settings.textures??{}
  };
}
