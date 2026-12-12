import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_LIGHTING_KIT_MANIFESTS } from "../../lighting-manifests.js";
import { spotLight } from "../../lighting.js";

const manifest = RENDER_LIGHTING_KIT_MANIFESTS.find(entry => entry.id === "spot-light-kit");

export function createSpotLightKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: spotLight }, config);
}
