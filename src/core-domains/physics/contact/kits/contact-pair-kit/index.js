import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_CONTACT_KIT_MANIFESTS } from "../../contact-manifests.js";
import { contactPair } from "../../contacts.js";

const manifest = PHYSICS_CONTACT_KIT_MANIFESTS.find(entry => entry.id === "contact-pair-kit");

export function createContactPairKit(config = {}) {
  return createPureOperationKit(manifest, { normalize: contactPair }, config);
}
