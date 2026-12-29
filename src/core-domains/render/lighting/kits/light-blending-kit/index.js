import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_LIGHTING_KIT_MANIFESTS } from "../../lighting-manifests.js";
import { blendLighting } from "../../irradiance.js";

const manifest = RENDER_LIGHTING_KIT_MANIFESTS.find(entry => entry.id === "light-blending-kit");

export const createLightBlendingKit = defineCalculation(manifest, { evaluate: blendLighting }, [
  {id:"lighting.blend",method:"evaluate",inputs:{"a":"vector3","b":"vector3","weight":"number"},output:"color",type:"vector3"}
]);
