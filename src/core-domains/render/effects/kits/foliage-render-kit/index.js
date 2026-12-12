import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_EFFECTS_KIT_MANIFESTS } from "../../effects-manifests.js";
import { foliageRender } from "../../effects.js";

const manifest = RENDER_EFFECTS_KIT_MANIFESTS.find(entry => entry.id === "foliage-render-kit");

export function createFoliageRenderKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: foliageRender }, config);
}
