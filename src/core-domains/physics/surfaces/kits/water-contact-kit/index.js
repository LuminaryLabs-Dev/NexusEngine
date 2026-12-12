import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_SURFACES_KIT_MANIFESTS } from "../../surfaces-manifests.js";
import { waterContact } from "../../surfaces.js";

const manifest = PHYSICS_SURFACES_KIT_MANIFESTS.find(entry => entry.id === "water-contact-kit");

export function createWaterContactKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: waterContact }, config);
}
