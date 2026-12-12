import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_SOLVER_KIT_MANIFESTS } from "../../solver-manifests.js";
import { restitutionSolver } from "../../linear-solver.js";

const manifest = PHYSICS_SOLVER_KIT_MANIFESTS.find(entry => entry.id === "restitution-solver-kit");

export function createRestitutionSolverKit(config = {}) {
  return createPureOperationKit(manifest, { solve: restitutionSolver }, config);
}
