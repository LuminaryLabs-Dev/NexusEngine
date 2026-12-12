import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_CONTACT_KIT_MANIFESTS } from "../../contact-manifests.js";
import { contactManifold } from "../../contacts.js";

const manifest = PHYSICS_CONTACT_KIT_MANIFESTS.find(entry => entry.id === "contact-manifold-kit");

export function createContactManifoldKit(config = {}) {
  return createPureOperationKit(manifest, { build: contactManifold }, config);
}
