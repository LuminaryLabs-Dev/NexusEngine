import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_LIGHTING_KIT_MANIFESTS } from "../../lighting-manifests.js";
import { contactShadow } from "../../lighting.js";

const manifest = RENDER_LIGHTING_KIT_MANIFESTS.find(entry => entry.id === "contact-shadow-kit");

export function createContactShadowKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: contactShadow }, config);
}
