import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_CONTACT_KIT_MANIFESTS } from "../../contact-manifests.js";
import { contactEvents } from "../../contacts.js";

const manifest = PHYSICS_CONTACT_KIT_MANIFESTS.find(entry => entry.id === "contact-enter-kit");

export function createContactEnterKit(config = {}) {
  return createPureOperationKit(manifest, { select: contactEvents(false, "enter") }, config);
}
