import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_CONTACT_KIT_MANIFESTS } from "../../contact-manifests.js";
import { contactPoint } from "../../contacts.js";

const manifest = PHYSICS_CONTACT_KIT_MANIFESTS.find(entry => entry.id === "contact-point-kit");

export function createContactPointKit(config = {}) {
  return createPureOperationKit(manifest, { midpoint: contactPoint }, config, [
    { id: "physics.contactPoint", method: "midpoint", inputs: { a: "vector3", b: "vector3" }, output: "position", type: "vector3" },
  ]);
}
