import { prepareCoupled, solveCoupled } from "../../mixed-step.js";
import { defineCalculation } from "../../../../pure-operation-kit.js";
import { PHYSICS_SOLVER_KIT_MANIFESTS } from "../../solver-manifests.js";
import { fixedStepSolver, advanceSpherePair } from "../../linear-solver.js";

export { advanceSpherePair };

const manifest = PHYSICS_SOLVER_KIT_MANIFESTS.find(entry => entry.id === "fixed-step-solver-kit");

export const createFixedStepSolverKit = defineCalculation(manifest, { solve: fixedStepSolver, prepareCoupled, solveCoupled, advanceSpherePair });
