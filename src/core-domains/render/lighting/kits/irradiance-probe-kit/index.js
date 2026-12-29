import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_LIGHTING_KIT_MANIFESTS } from "../../lighting-manifests.js";
import { sampleIrradiance } from "../../irradiance.js";

const manifest = RENDER_LIGHTING_KIT_MANIFESTS.find(entry => entry.id === "irradiance-probe-kit");

export const createIrradianceProbeKit = defineCalculation(manifest, { evaluate: sampleIrradiance }, [
  {id:"lighting.sampleProbe",method:"evaluate",inputs:{"position":"vector3","spacing":"number","values":"array"},output:"color",type:"vector3"}
]);
