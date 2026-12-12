import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_LIGHTING_KIT_MANIFESTS } from "../../lighting-manifests.js";
import { shadowMap } from "../../lighting.js";

const manifest = RENDER_LIGHTING_KIT_MANIFESTS.find(entry => entry.id === "shadow-map-kit");

export function createShadowMapKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: shadowMap }, config);
}
