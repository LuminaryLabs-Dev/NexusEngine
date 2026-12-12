import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_SURFACES_KIT_MANIFESTS } from "../../surfaces-manifests.js";
import { groundContact } from "../../surfaces.js";

const manifest = PHYSICS_SURFACES_KIT_MANIFESTS.find(entry => entry.id === "ground-contact-kit");

export function createGroundContactKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: groundContact }, config);
}
