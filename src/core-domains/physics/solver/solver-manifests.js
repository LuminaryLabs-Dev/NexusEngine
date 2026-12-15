import { domainNode, atomicKit } from "../../manifest-input.js";

const domainPath = "n:physics:solver";
const requires = ["n:physics", "physics:contact-manifold", "physics:body-registry", "physics:material", "physics:distance-constraint"];
const proofReferences = ["tests/core-domains/core-physics-linear-solver.mjs", "tests/core-domains/core-physics-mixed-solver.mjs", "tests/core-domains/core-physics-mixed-step-integration.mjs", "tests/core-domains/core-physics-solver-tick.mjs"];

export const PHYSICS_SOLVER_KIT_MANIFESTS = Object.freeze([
  atomicKit({
    id: "fixed-step-solver-kit", domainPath, apiName: "physicsFixedStepSolver", requires,
    responsibility: "Integrate fixed steps and solve coupled contact and joint islands.",
    provides: ["n:physics:solver", "physics:fixed-step-solver"], proofReferences,
    module: "./src/core-domains/physics/solver/kits/fixed-step-solver-kit/index.js",
    exportName: "createFixedStepSolverKit", publicSubpath: "./domains/physics/solver/fixed-step-solver"
  }),
  atomicKit({
    id: "accumulator-kit", domainPath, apiName: "physicsAccumulator", requires,
    responsibility: "Partition elapsed time into ticks, remainder and dropped time.",
    provides: ["physics:accumulator"], proofReferences,
    module: "./src/core-domains/physics/solver/kits/accumulator-kit/index.js",
    exportName: "createAccumulatorKit", publicSubpath: "./domains/physics/solver/accumulator"
  }),
  atomicKit({
    id: "solver-iteration-kit", domainPath, apiName: "physicsSolverIteration", requires,
    responsibility: "Check iteration budgets.",
    provides: ["physics:solver-iteration"], proofReferences,
    module: "./src/core-domains/physics/solver/kits/solver-iteration-kit/index.js",
    exportName: "createSolverIterationKit", publicSubpath: "./domains/physics/solver/solver-iteration"
  }),
  atomicKit({
    id: "island-solver-kit", domainPath, apiName: "physicsIslandSolver", requires,
    responsibility: "Partition connected dynamic bodies without joining through static anchors.",
    provides: ["physics:island-solver"], proofReferences,
    module: "./src/core-domains/physics/solver/kits/island-solver-kit/index.js",
    exportName: "createIslandSolverKit", publicSubpath: "./domains/physics/solver/island-solver"
  }),
  atomicKit({
    id: "constraint-solver-kit", domainPath, apiName: "physicsConstraintSolver", requires,
    responsibility: "Project distance, scalar and coupled pair constraints with break measurements.",
    provides: ["physics:constraint-solver"], proofReferences,
    module: "./src/core-domains/physics/solver/kits/constraint-solver-kit/index.js",
    exportName: "createConstraintSolverKit", publicSubpath: "./domains/physics/solver/constraint-solver"
  }),
  atomicKit({
    id: "impulse-solver-kit", domainPath, apiName: "physicsImpulseSolver", requires,
    responsibility: "Apply equal and opposite linear impulses.",
    provides: ["physics:impulse-solver"], proofReferences,
    module: "./src/core-domains/physics/solver/kits/impulse-solver-kit/index.js",
    exportName: "createImpulseSolverKit", publicSubpath: "./domains/physics/solver/impulse-solver"
  }),
  atomicKit({
    id: "sequential-impulse-kit", domainPath, apiName: "physicsSequentialImpulse", requires,
    responsibility: "Sweep ordered contact rows over shared body state.",
    provides: ["physics:sequential-impulse"], proofReferences,
    module: "./src/core-domains/physics/solver/kits/sequential-impulse-kit/index.js",
    exportName: "createSequentialImpulseKit", publicSubpath: "./domains/physics/solver/sequential-impulse"
  }),
  atomicKit({
    id: "contact-resolution-kit", domainPath, apiName: "physicsContactResolution", requires,
    responsibility: "Resolve normal and friction impulses between two bodies.",
    provides: ["physics:contact-resolution"], proofReferences,
    module: "./src/core-domains/physics/solver/kits/contact-resolution-kit/index.js",
    exportName: "createContactResolutionKit", publicSubpath: "./domains/physics/solver/contact-resolution"
  }),
  atomicKit({
    id: "positional-correction-kit", domainPath, apiName: "physicsPositionalCorrection", requires,
    responsibility: "Separate penetrations in proportion to inverse mass.",
    provides: ["physics:positional-correction"], proofReferences,
    module: "./src/core-domains/physics/solver/kits/positional-correction-kit/index.js",
    exportName: "createPositionalCorrectionKit", publicSubpath: "./domains/physics/solver/positional-correction"
  }),
  atomicKit({
    id: "friction-solver-kit", domainPath, apiName: "physicsFrictionSolver", requires,
    responsibility: "Clamp tangential impulses to the Coulomb bound.",
    provides: ["physics:friction-solver"], proofReferences,
    module: "./src/core-domains/physics/solver/kits/friction-solver-kit/index.js",
    exportName: "createFrictionSolverKit", publicSubpath: "./domains/physics/solver/friction-solver"
  }),
  atomicKit({
    id: "restitution-solver-kit", domainPath, apiName: "physicsRestitutionSolver", requires,
    responsibility: "Evaluate restitution above a closing speed threshold.",
    provides: ["physics:restitution-solver"], proofReferences,
    module: "./src/core-domains/physics/solver/kits/restitution-solver-kit/index.js",
    exportName: "createRestitutionSolverKit", publicSubpath: "./domains/physics/solver/restitution-solver"
  }),
  atomicKit({
    id: "stabilization-kit", domainPath, apiName: "physicsStabilization", requires,
    responsibility: "Remove small velocity noise.",
    provides: ["physics:stabilization"], proofReferences,
    module: "./src/core-domains/physics/solver/kits/stabilization-kit/index.js",
    exportName: "createStabilizationKit", publicSubpath: "./domains/physics/solver/stabilization"
  }),
  atomicKit({
    id: "solver-convergence-kit", domainPath, apiName: "physicsSolverConvergence", requires,
    responsibility: "Measure residual approach speeds.",
    provides: ["physics:solver-convergence"], proofReferences,
    module: "./src/core-domains/physics/solver/kits/solver-convergence-kit/index.js",
    exportName: "createSolverConvergenceKit", publicSubpath: "./domains/physics/solver/solver-convergence"
  }),
]);

export const physicsSolverSubdomainManifest = domainNode({
  id: "physics-solver-domain", domainPath, parentDomainPath: "n:physics",
  label: "Physics Solver", responsibility: "Bounded time stepping and coupled linear and angular impulse resolution.",
  owns: ["Bounded time stepping and coupled linear and angular impulse resolution"], forbiddenResponsibilities: ["native provider ownership and persistent body state"],
  requires, provides: PHYSICS_SOLVER_KIT_MANIFESTS.flatMap(kit => kit.provides), proofReferences
});
