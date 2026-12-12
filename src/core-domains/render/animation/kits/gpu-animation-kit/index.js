import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_ANIMATION_KIT_MANIFESTS } from "../../animation-manifests.js";
import { gpuAnimation } from "../../animation.js";

const manifest = RENDER_ANIMATION_KIT_MANIFESTS.find(entry => entry.id === "gpu-animation-kit");

export function createGpuAnimationKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: gpuAnimation }, config);
}
