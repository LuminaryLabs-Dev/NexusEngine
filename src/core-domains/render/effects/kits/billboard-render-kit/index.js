import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_EFFECTS_KIT_MANIFESTS } from "../../effects-manifests.js";
import { billboardRender } from "../../effects.js";

const manifest = RENDER_EFFECTS_KIT_MANIFESTS.find(entry => entry.id === "billboard-render-kit");

export function createBillboardRenderKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: billboardRender }, config);
}
