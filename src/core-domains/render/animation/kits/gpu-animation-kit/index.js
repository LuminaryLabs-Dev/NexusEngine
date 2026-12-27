import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_ANIMATION_KIT_MANIFESTS } from "../../animation-manifests.js";
import { gpuAnimation } from "../../animation.js";

const manifest = RENDER_ANIMATION_KIT_MANIFESTS.find(entry => entry.id === "gpu-animation-kit");

export const createGpuAnimationKit = defineCalculation(manifest, { evaluate: gpuAnimation });
