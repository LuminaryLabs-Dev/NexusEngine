import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_LIGHTING_KIT_MANIFESTS } from "../../lighting-manifests.js";
import { ambientLight } from "../../lighting.js";

const manifest = RENDER_LIGHTING_KIT_MANIFESTS.find(entry => entry.id === "ambient-light-kit");

export function createAmbientLightKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: ambientLight }, config);
}
