import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_LIGHTING_KIT_MANIFESTS } from "../../lighting-manifests.js";
import { bakeLighting } from "../../irradiance.js";

const manifest = RENDER_LIGHTING_KIT_MANIFESTS.find(entry => entry.id === "light-baking-kit");

export const createLightBakingKit = defineCalculation(manifest, { evaluate: bakeLighting }, [
  {id:"lighting.bake",method:"evaluate",inputs:{"request":"object"},output:"samples",type:"array"}
]);
