import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_CONTACT_KIT_MANIFESTS } from "../../contact-manifests.js";
import { contactPersistence } from "../../contacts.js";

const manifest = PHYSICS_CONTACT_KIT_MANIFESTS.find(entry => entry.id === "contact-persistence-kit");

export function createContactPersistenceKit(config = {}) {
  return createPureOperationKit(manifest, { diff: contactPersistence }, config);
}
