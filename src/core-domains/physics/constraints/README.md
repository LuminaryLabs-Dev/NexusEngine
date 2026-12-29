<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Physics Constraints · `n:physics:constraints`

Own portable constraint descriptors, exact records, lifecycle status, revisions, and break policy semantics.

[Physics exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:physics:constraints ball-socket-constraint-kit` from the checkout root. Look for `createBallSocketConstraintKit` and its public entry.

- Required tokens — `n:physics`, `physics:body-registry`, `physics:command-schema`, `physics:event-schema`, `physics:state-schema`
- Optional tokens — None declared
- Contract evidence — [core-physics-constraints-descriptors.mjs](../../../../tests/core-domains/core-physics-constraints-descriptors.mjs), [core-physics-constraints-integration.mjs](../../../../tests/core-domains/core-physics-constraints-integration.mjs), [core-physics-constraints-public.mjs](../../../../tests/core-domains/core-physics-constraints-public.mjs), [core-physics-constraints-registry.mjs](../../../../tests/core-domains/core-physics-constraints-registry.mjs)

Public entry   `nexusengine/domains/physics/constraints`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`ball-socket-constraint-kit`](kits/ball-socket-constraint-kit/index.js) | `createBallSocketConstraintKit` from `nexusengine/domains/physics/constraints/ball-socket` | None declared |
| [`cone-twist-constraint-kit`](kits/cone-twist-constraint-kit/index.js) | `createConeTwistConstraintKit` from `nexusengine/domains/physics/constraints/cone-twist` | None declared |
| [`distance-constraint-kit`](kits/distance-constraint-kit/index.js) | `createDistanceConstraintKit` from `nexusengine/domains/physics/constraints/distance` | None declared |
| [`drive-constraint-kit`](kits/drive-constraint-kit/index.js) | `createDriveConstraintKit` from `nexusengine/domains/physics/constraints/drive` | None declared |
| [`fixed-constraint-kit`](kits/fixed-constraint-kit/index.js) | `createFixedConstraintKit` from `nexusengine/domains/physics/constraints/fixed` | None declared |
| [`hinge-constraint-kit`](kits/hinge-constraint-kit/index.js) | `createHingeConstraintKit` from `nexusengine/domains/physics/constraints/hinge` | None declared |
| [`limit-constraint-kit`](kits/limit-constraint-kit/index.js) | `createLimitConstraintKit` from `nexusengine/domains/physics/constraints/limit` | None declared |
| [`motor-constraint-kit`](kits/motor-constraint-kit/index.js) | `createMotorConstraintKit` from `nexusengine/domains/physics/constraints/motor` | None declared |
| [`slider-constraint-kit`](kits/slider-constraint-kit/index.js) | `createSliderConstraintKit` from `nexusengine/domains/physics/constraints/slider` | None declared |
| [`spring-constraint-kit`](kits/spring-constraint-kit/index.js) | `createSpringConstraintKit` from `nexusengine/domains/physics/constraints/spring` | None declared |
| [`constraint-break-kit`](kits/constraint-break-kit/index.js) | `createConstraintBreakKit` from `nexusengine/domains/physics/constraints/break` | None declared |
| [`constraint-registry-kit`](kits/constraint-registry-kit/index.js) | `createConstraintRegistryKit` from `nexusengine/domains/physics/constraints/registry` | `n:physics`, `physics:ball-socket-constraint`, `physics:body-registry`, `physics:command-schema`, `physics:cone-twist-constraint`, `physics:constraint-break`, `physics:distance-constraint`, `physics:drive-constraint`, `physics:event-schema`, `physics:fixed-constraint`, `physics:hinge-constraint`, `physics:limit-constraint`, `physics:motor-constraint`, `physics:slider-constraint`, `physics:spring-constraint`, `physics:state-schema` |

If installation reports `n:physics` missing, check the provider in [`n:physics`](../README.md) before changing the consumer.

For a Sequence, inspect `physicsBallSocketConstraint.inspect` from `ball-socket-constraint-kit`. Match its ports before binding a step.

- Inputs — `input (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — body records or body deletion, collision detection or contact generation, constraint solving or impulse application, provider-native constraint handles, rendering or gameplay consequences.
<!-- End generated domain guide. -->
