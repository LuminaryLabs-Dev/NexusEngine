import { createFixedStepSolverKit } from "./kits/fixed-step-solver-kit/index.js";
import { createAccumulatorKit } from "./kits/accumulator-kit/index.js";
import { createSolverIterationKit } from "./kits/solver-iteration-kit/index.js";
import { createIslandSolverKit } from "./kits/island-solver-kit/index.js";
import { createConstraintSolverKit } from "./kits/constraint-solver-kit/index.js";
import { createImpulseSolverKit } from "./kits/impulse-solver-kit/index.js";
import { createSequentialImpulseKit } from "./kits/sequential-impulse-kit/index.js";
import { createContactResolutionKit } from "./kits/contact-resolution-kit/index.js";
import { createPositionalCorrectionKit } from "./kits/positional-correction-kit/index.js";
import { createFrictionSolverKit } from "./kits/friction-solver-kit/index.js";
import { createRestitutionSolverKit } from "./kits/restitution-solver-kit/index.js";
import { createStabilizationKit } from "./kits/stabilization-kit/index.js";
import { createSolverConvergenceKit } from "./kits/solver-convergence-kit/index.js";

export {
  createFixedStepSolverKit,
  createAccumulatorKit,
  createSolverIterationKit,
  createIslandSolverKit,
  createConstraintSolverKit,
  createImpulseSolverKit,
  createSequentialImpulseKit,
  createContactResolutionKit,
  createPositionalCorrectionKit,
  createFrictionSolverKit,
  createRestitutionSolverKit,
  createStabilizationKit,
  createSolverConvergenceKit
};
export { PHYSICS_SOLVER_KIT_MANIFESTS, physicsSolverSubdomainManifest } from "./solver-manifests.js";

export function createPhysicsSolverDomain(config = {}) {
  return [
    createFixedStepSolverKit(config.fixedStepSolver),
    createAccumulatorKit(config.accumulator),
    createSolverIterationKit(config.solverIteration),
    createIslandSolverKit(config.islandSolver),
    createConstraintSolverKit(config.constraintSolver),
    createImpulseSolverKit(config.impulseSolver),
    createSequentialImpulseKit(config.sequentialImpulse),
    createContactResolutionKit(config.contactResolution),
    createPositionalCorrectionKit(config.positionalCorrection),
    createFrictionSolverKit(config.frictionSolver),
    createRestitutionSolverKit(config.restitutionSolver),
    createStabilizationKit(config.stabilization),
    createSolverConvergenceKit(config.solverConvergence)
  ];
}
export { solveCoupled } from "./mixed-step.js";
export { accumulator, contactResolution, fixedStepSolver } from "./linear-solver.js";
