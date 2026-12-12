import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_LIGHTING_KIT_MANIFESTS } from "../../lighting-manifests.js";
import { lightCulling } from "../../lighting.js";

const manifest = RENDER_LIGHTING_KIT_MANIFESTS.find(entry => entry.id === "light-culling-kit");

export function createLightCullingKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: lightCulling }, config);
}
