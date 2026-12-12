import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_SOLVER_KIT_MANIFESTS } from "../../solver-manifests.js";
import { islandSolver } from "../../linear-solver.js";

const manifest = PHYSICS_SOLVER_KIT_MANIFESTS.find(entry => entry.id === "island-solver-kit");

export function createIslandSolverKit(config = {}) {
  return createPureOperationKit(manifest, { solve: islandSolver }, config);
}
