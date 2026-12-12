import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_SOLVER_KIT_MANIFESTS } from "../../solver-manifests.js";
import { solverIteration } from "../../linear-solver.js";

const manifest = PHYSICS_SOLVER_KIT_MANIFESTS.find(entry => entry.id === "solver-iteration-kit");

export function createSolverIterationKit(config = {}) {
  return createPureOperationKit(manifest, { solve: solverIteration }, config);
}
