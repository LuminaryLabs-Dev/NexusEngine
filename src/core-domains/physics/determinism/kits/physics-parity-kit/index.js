import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_DETERMINISM_KIT_MANIFESTS } from "../../determinism-manifests.js";
import { firstDifference } from "../../state.js";

const manifest = PHYSICS_DETERMINISM_KIT_MANIFESTS.find(entry => entry.id === "physics-parity-kit");

export function createPhysicsParityKit(config = {}) {
  return createPureOperationKit(manifest, { firstDifference }, config);
}
