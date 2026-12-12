import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_LIGHTING_KIT_MANIFESTS } from "../../lighting-manifests.js";
import { directionalLight } from "../../lighting.js";

const manifest = RENDER_LIGHTING_KIT_MANIFESTS.find(entry => entry.id === "directional-light-kit");

export function createDirectionalLightKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: directionalLight }, config);
}
