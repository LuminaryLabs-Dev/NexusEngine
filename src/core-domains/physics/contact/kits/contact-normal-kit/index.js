import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_CONTACT_KIT_MANIFESTS } from "../../contact-manifests.js";
import { contactNormal } from "../../contacts.js";

const manifest = PHYSICS_CONTACT_KIT_MANIFESTS.find(entry => entry.id === "contact-normal-kit");

export function createContactNormalKit(config = {}) {
  return createPureOperationKit(manifest, { normalize: contactNormal }, config, [
    { id: "physics.contactNormal", method: "normalize", inputs: { normal: "vector3" }, output: "direction", type: "vector3" },
  ]);
}
