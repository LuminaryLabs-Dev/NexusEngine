import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_DETERMINISM_KIT_MANIFESTS } from "../../determinism-manifests.js";
import { captureCheckpoint } from "../../state.js";

const manifest = PHYSICS_DETERMINISM_KIT_MANIFESTS.find(entry => entry.id === "physics-checkpoint-kit");

export function createPhysicsCheckpointKit(config = {}) {
  return createPureOperationKit(manifest, { captureCheckpoint }, config);
}
