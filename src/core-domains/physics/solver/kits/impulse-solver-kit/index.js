import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_SOLVER_KIT_MANIFESTS } from "../../solver-manifests.js";
import { impulseSolver } from "../../linear-solver.js";

const manifest = PHYSICS_SOLVER_KIT_MANIFESTS.find(entry => entry.id === "impulse-solver-kit");

export function createImpulseSolverKit(config = {}) {
  return createPureOperationKit(manifest, { solve: impulseSolver }, config);
}
