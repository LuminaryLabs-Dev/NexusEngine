import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_LIGHTING_KIT_MANIFESTS } from "../../lighting-manifests.js";
import { lightBinding } from "../../lighting.js";

const manifest = RENDER_LIGHTING_KIT_MANIFESTS.find(entry => entry.id === "light-binding-kit");

export function createLightBindingKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: lightBinding }, config);
}
