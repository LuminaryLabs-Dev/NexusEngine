import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_EFFECTS_KIT_MANIFESTS } from "../../effects-manifests.js";
import { waterRender } from "../../effects.js";

const manifest = RENDER_EFFECTS_KIT_MANIFESTS.find(entry => entry.id === "water-render-kit");

export function createWaterRenderKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: waterRender }, config);
}
