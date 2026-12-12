import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_SOLVER_KIT_MANIFESTS } from "../../solver-manifests.js";
import { stabilization } from "../../linear-solver.js";

const manifest = PHYSICS_SOLVER_KIT_MANIFESTS.find(entry => entry.id === "stabilization-kit");

export function createStabilizationKit(config = {}) {
  return createPureOperationKit(manifest, { solve: stabilization }, config);
}
