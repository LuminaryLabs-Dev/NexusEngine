import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_ANIMATION_KIT_MANIFESTS } from "../../animation-manifests.js";
import { skinningRender } from "../../animation.js";

const manifest = RENDER_ANIMATION_KIT_MANIFESTS.find(entry => entry.id === "skinning-render-kit");

export function createSkinningRenderKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: skinningRender }, config);
}
