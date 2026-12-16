import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_EXECUTION_KIT_MANIFESTS } from "../../execution-manifests.js";
import { createPhysicsPool } from "../../workers.js";
import { createPhysicsPipeline } from "../../pipeline.js";

const manifest = PHYSICS_EXECUTION_KIT_MANIFESTS.find(entry => entry.id === "physics-parallel-dispatch-kit");

export function createPhysicsParallelDispatchKit(config = {}) {
  return createPureOperationKit(manifest, { createPhysicsPool, createPhysicsPipeline }, config);
}
