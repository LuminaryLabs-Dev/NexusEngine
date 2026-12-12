import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_SOLVER_KIT_MANIFESTS } from "../../solver-manifests.js";
import { frictionSolver } from "../../linear-solver.js";

const manifest = PHYSICS_SOLVER_KIT_MANIFESTS.find(entry => entry.id === "friction-solver-kit");

export function createFrictionSolverKit(config = {}) {
  return createPureOperationKit(manifest, { solve: frictionSolver }, config);
}
