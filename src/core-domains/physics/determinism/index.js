import { createDeterministicMathKit } from "./kits/deterministic-math-kit/index.js";
import { createDeterministicOrderKit } from "./kits/deterministic-order-kit/index.js";
import { createDeterministicSeedKit } from "./kits/deterministic-seed-kit/index.js";
import { createPhysicsStateHashKit } from "./kits/physics-state-hash-kit/index.js";
import { createPhysicsParityKit } from "./kits/physics-parity-kit/index.js";
import { createPhysicsCheckpointKit } from "./kits/physics-checkpoint-kit/index.js";
import { createPhysicsRollbackKit } from "./kits/physics-rollback-kit/index.js";
import { createPhysicsReplayKit } from "./kits/physics-replay-kit/index.js";

export {
  createDeterministicMathKit,
  createDeterministicOrderKit,
  createDeterministicSeedKit,
  createPhysicsStateHashKit,
  createPhysicsParityKit,
  createPhysicsCheckpointKit,
  createPhysicsRollbackKit,
  createPhysicsReplayKit
};
export { PHYSICS_DETERMINISM_KIT_MANIFESTS, physicsDeterminismSubdomainManifest } from "./determinism-manifests.js";
export { fixedTime } from "./state.js";
export { deterministicOrder } from "./state.js";
export { islandRandom } from "./state.js";
export { stateHash } from "./state.js";
export { firstDifference } from "./state.js";
export { captureCheckpoint } from "./state.js";
export { restoreCheckpoint } from "./state.js";
export { replayFrames } from "./state.js";

export function createPhysicsDeterminismDomain(config = {}) {
  return [
    createDeterministicMathKit(config.deterministicMath),
    createDeterministicOrderKit(config.deterministicOrder),
    createDeterministicSeedKit(config.deterministicSeed),
    createPhysicsStateHashKit(config.stateHash),
    createPhysicsParityKit(config.parity),
    createPhysicsCheckpointKit(config.checkpoint),
    createPhysicsRollbackKit(config.rollback),
    createPhysicsReplayKit(config.replay)
  ];
}
