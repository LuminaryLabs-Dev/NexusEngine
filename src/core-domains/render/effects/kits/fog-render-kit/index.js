import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_EFFECTS_KIT_MANIFESTS } from "../../effects-manifests.js";
import { fogRender } from "../../effects.js";

const manifest = RENDER_EFFECTS_KIT_MANIFESTS.find(entry => entry.id === "fog-render-kit");

export function createFogRenderKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: fogRender }, config);
}
