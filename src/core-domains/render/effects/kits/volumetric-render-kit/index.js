import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_EFFECTS_KIT_MANIFESTS } from "../../effects-manifests.js";
import { volumetricRender } from "../../effects.js";

const manifest = RENDER_EFFECTS_KIT_MANIFESTS.find(entry => entry.id === "volumetric-render-kit");

export const createVolumetricRenderKit = defineCalculation(manifest, { evaluate: volumetricRender });
