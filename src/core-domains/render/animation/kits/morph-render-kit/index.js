import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_ANIMATION_KIT_MANIFESTS } from "../../animation-manifests.js";
import { morphRender } from "../../animation.js";

const manifest = RENDER_ANIMATION_KIT_MANIFESTS.find(entry => entry.id === "morph-render-kit");

export const createMorphRenderKit = defineCalculation(manifest, { evaluate: morphRender });
