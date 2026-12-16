import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_EXECUTION_KIT_MANIFESTS } from "../../execution-manifests.js";
import { partitionIslands } from "../../execution.js";

const manifest = PHYSICS_EXECUTION_KIT_MANIFESTS.find(entry => entry.id === "physics-island-kit");

export function createPhysicsIslandKit(config = {}) {
  return createPureOperationKit(manifest, { partitionIslands }, config);
}
