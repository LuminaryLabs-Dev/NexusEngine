import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_SURFACES_KIT_MANIFESTS } from "../../surfaces-manifests.js";
import { surfaceClassification } from "../../surfaces.js";

const manifest = PHYSICS_SURFACES_KIT_MANIFESTS.find(entry => entry.id === "surface-classification-kit");

export function createSurfaceClassificationKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: surfaceClassification }, config);
}
