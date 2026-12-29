<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Physics Solver · `n:physics:solver`

Bounded time stepping and coupled linear and angular impulse resolution.

[Physics exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:physics:solver fixed-step-solver-kit` from the checkout root. Look for `createFixedStepSolverKit` and its public entry.

- Required tokens — `n:physics`, `physics:body-registry`, `physics:contact-manifold`, `physics:distance-constraint`, `physics:material`
- Optional tokens — None declared
- Contract evidence — [core-physics-linear-solver.mjs](../../../../tests/core-domains/core-physics-linear-solver.mjs), [core-physics-mixed-solver.mjs](../../../../tests/core-domains/core-physics-mixed-solver.mjs), [core-physics-mixed-step-integration.mjs](../../../../tests/core-domains/core-physics-mixed-step-integration.mjs), [core-physics-solver-tick.mjs](../../../../tests/core-domains/core-physics-solver-tick.mjs)

Public entry   `nexusengine/domains/physics/solver`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`fixed-step-solver-kit`](kits/fixed-step-solver-kit/index.js) | `createFixedStepSolverKit` from `nexusengine/domains/physics/solver/fixed-step-solver` | None declared |
| [`accumulator-kit`](kits/accumulator-kit/index.js) | `createAccumulatorKit` from `nexusengine/domains/physics/solver/accumulator` | None declared |
| [`solver-iteration-kit`](kits/solver-iteration-kit/index.js) | `createSolverIterationKit` from `nexusengine/domains/physics/solver/solver-iteration` | None declared |
| [`island-solver-kit`](kits/island-solver-kit/index.js) | `createIslandSolverKit` from `nexusengine/domains/physics/solver/island-solver` | None declared |
| [`constraint-solver-kit`](kits/constraint-solver-kit/index.js) | `createConstraintSolverKit` from `nexusengine/domains/physics/solver/constraint-solver` | None declared |
| [`impulse-solver-kit`](kits/impulse-solver-kit/index.js) | `createImpulseSolverKit` from `nexusengine/domains/physics/solver/impulse-solver` | None declared |
| [`sequential-impulse-kit`](kits/sequential-impulse-kit/index.js) | `createSequentialImpulseKit` from `nexusengine/domains/physics/solver/sequential-impulse` | None declared |
| [`contact-resolution-kit`](kits/contact-resolution-kit/index.js) | `createContactResolutionKit` from `nexusengine/domains/physics/solver/contact-resolution` | None declared |
| [`positional-correction-kit`](kits/positional-correction-kit/index.js) | `createPositionalCorrectionKit` from `nexusengine/domains/physics/solver/positional-correction` | None declared |
| [`friction-solver-kit`](kits/friction-solver-kit/index.js) | `createFrictionSolverKit` from `nexusengine/domains/physics/solver/friction-solver` | None declared |
| [`restitution-solver-kit`](kits/restitution-solver-kit/index.js) | `createRestitutionSolverKit` from `nexusengine/domains/physics/solver/restitution-solver` | None declared |
| [`stabilization-kit`](kits/stabilization-kit/index.js) | `createStabilizationKit` from `nexusengine/domains/physics/solver/stabilization` | None declared |
| [`solver-convergence-kit`](kits/solver-convergence-kit/index.js) | `createSolverConvergenceKit` from `nexusengine/domains/physics/solver/solver-convergence` | None declared |

For a Sequence, inspect `physicsFixedStepSolver.advanceSpherePair` from `fixed-step-solver-kit`. Match its ports before binding a step.

- Inputs — `first (data)`, `second (data)`
- Optional inputs — `options (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — native provider ownership and persistent body state.
<!-- End generated domain guide. -->
