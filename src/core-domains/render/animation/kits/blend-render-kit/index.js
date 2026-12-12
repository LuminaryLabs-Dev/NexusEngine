import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_ANIMATION_KIT_MANIFESTS } from "../../animation-manifests.js";
import { blendRender } from "../../animation.js";

const manifest = RENDER_ANIMATION_KIT_MANIFESTS.find(entry => entry.id === "blend-render-kit");

export function createBlendRenderKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: blendRender }, config);
}
