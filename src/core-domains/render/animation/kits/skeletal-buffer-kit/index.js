import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_ANIMATION_KIT_MANIFESTS } from "../../animation-manifests.js";
import { skeletalBuffer } from "../../animation.js";

const manifest = RENDER_ANIMATION_KIT_MANIFESTS.find(entry => entry.id === "skeletal-buffer-kit");

export function createSkeletalBufferKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: skeletalBuffer }, config);
}
