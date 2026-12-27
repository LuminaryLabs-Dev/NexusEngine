import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_ANIMATION_KIT_MANIFESTS } from "../../animation-manifests.js";
import { animationRenderState } from "../../animation.js";

const manifest = RENDER_ANIMATION_KIT_MANIFESTS.find(entry => entry.id === "animation-render-state-kit");

export const createAnimationRenderStateKit = defineCalculation(manifest, { evaluate: animationRenderState });
