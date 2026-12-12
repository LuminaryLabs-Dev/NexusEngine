import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_SOLVER_KIT_MANIFESTS } from "../../solver-manifests.js";
import { sequentialImpulse } from "../../linear-solver.js";

const manifest = PHYSICS_SOLVER_KIT_MANIFESTS.find(entry => entry.id === "sequential-impulse-kit");

export function createSequentialImpulseKit(config = {}) {
  return createPureOperationKit(manifest, { solve: sequentialImpulse }, config);
}
