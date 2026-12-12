import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_LIGHTING_KIT_MANIFESTS } from "../../lighting-manifests.js";
import { shadowCaster } from "../../lighting.js";

const manifest = RENDER_LIGHTING_KIT_MANIFESTS.find(entry => entry.id === "shadow-caster-kit");

export function createShadowCasterKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: shadowCaster }, config);
}
