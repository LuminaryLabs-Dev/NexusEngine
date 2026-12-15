import { prepareCoupled, solveCoupled } from "../../mixed-step.js";
import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_SOLVER_KIT_MANIFESTS } from "../../solver-manifests.js";
import { fixedStepSolver, advanceSpherePair } from "../../linear-solver.js";

const manifest = PHYSICS_SOLVER_KIT_MANIFESTS.find(entry => entry.id === "fixed-step-solver-kit");

export function createFixedStepSolverKit(config = {}) {
  return createPureOperationKit(manifest, { solve: fixedStepSolver, prepareCoupled, solveCoupled, advanceSpherePair }, config);
}
