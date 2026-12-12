import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_SOLVER_KIT_MANIFESTS } from "../../solver-manifests.js";
import { solverConvergence } from "../../linear-solver.js";

const manifest = PHYSICS_SOLVER_KIT_MANIFESTS.find(entry => entry.id === "solver-convergence-kit");

export function createSolverConvergenceKit(config = {}) {
  return createPureOperationKit(manifest, { solve: solverConvergence }, config);
}
