import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_DETERMINISM_KIT_MANIFESTS } from "../../determinism-manifests.js";
import { replayFrames } from "../../state.js";

const manifest = PHYSICS_DETERMINISM_KIT_MANIFESTS.find(entry => entry.id === "physics-replay-kit");

export function createPhysicsReplayKit(config = {}) {
  return createPureOperationKit(manifest, { replayFrames }, config);
}
