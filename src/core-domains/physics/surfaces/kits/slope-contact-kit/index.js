import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_SURFACES_KIT_MANIFESTS } from "../../surfaces-manifests.js";
import { slopeContact } from "../../surfaces.js";

const manifest = PHYSICS_SURFACES_KIT_MANIFESTS.find(entry => entry.id === "slope-contact-kit");

export function createSlopeContactKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: slopeContact }, config);
}
