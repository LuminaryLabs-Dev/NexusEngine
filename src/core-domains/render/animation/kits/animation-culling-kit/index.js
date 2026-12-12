import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_ANIMATION_KIT_MANIFESTS } from "../../animation-manifests.js";
import { animationCulling } from "../../animation.js";

const manifest = RENDER_ANIMATION_KIT_MANIFESTS.find(entry => entry.id === "animation-culling-kit");

export function createAnimationCullingKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: animationCulling }, config);
}
