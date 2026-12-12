import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_LIGHTING_KIT_MANIFESTS } from "../../lighting-manifests.js";
import { pointLight } from "../../lighting.js";

const manifest = RENDER_LIGHTING_KIT_MANIFESTS.find(entry => entry.id === "point-light-kit");

export function createPointLightKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: pointLight }, config);
}
