<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Physics Detection · `n:physics:detection`

Own provider-neutral broad-phase and narrow-phase collision classification without contact or solver behavior.

[Physics exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:physics:detection collision-detection-result-kit` from the checkout root. Look for `createCollisionDetectionResultKit` and its public entry.

- Required tokens — `n:physics`, `n:physics:collider`, `n:physics:shape`
- Optional tokens — None declared
- Contract evidence — [core-physics-detection-smoke.mjs](../../../../tests/core-domains/core-physics-detection-smoke.mjs)

Public entry   `nexusengine/domains/physics/detection`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`collision-detection-result-kit`](kits/collision-detection-result-kit/index.js) | `createCollisionDetectionResultKit` from `nexusengine/domains/physics/detection/result` | None declared |
| [`broad-phase-pair-kit`](kits/broad-phase-pair-kit/index.js) | `createBroadPhasePairKit` from `nexusengine/domains/physics/detection/broad-phase-pair` | None declared |
| [`spatial-partition-kit`](kits/spatial-partition-kit/index.js) | `createSpatialPartitionKit` from `nexusengine/domains/physics/detection/spatial-partition` | `n:physics`, `n:physics:collider`, `n:physics:shape` |
| [`dynamic-tree-kit`](kits/dynamic-tree-kit/index.js) | `createDynamicTreeKit` from `nexusengine/domains/physics/detection/dynamic-tree` | None declared |
| [`sweep-and-prune-kit`](kits/sweep-and-prune-kit/index.js) | `createSweepAndPruneKit` from `nexusengine/domains/physics/detection/sweep-and-prune` | None declared |
| [`shape-intersection-kit`](kits/shape-intersection-kit/index.js) | `createShapeIntersectionKit` from `nexusengine/domains/physics/detection/shape-intersection` | None declared |
| [`gjk-detection-kit`](kits/gjk-detection-kit/index.js) | `createGjkDetectionKit` from `nexusengine/domains/physics/detection/gjk` | None declared |
| [`epa-penetration-kit`](kits/epa-penetration-kit/index.js) | `createEpaPenetrationKit` from `nexusengine/domains/physics/detection/epa` | None declared |
| [`continuous-collision-kit`](kits/continuous-collision-kit/index.js) | `createContinuousCollisionKit` from `nexusengine/domains/physics/detection/continuous-collision` | None declared |
| [`narrow-phase-kit`](kits/narrow-phase-kit/index.js) | `createNarrowPhaseKit` from `nexusengine/domains/physics/detection/narrow-phase` | None declared |
| [`broad-phase-kit`](kits/broad-phase-kit/index.js) | `createBroadPhaseKit` from `nexusengine/domains/physics/detection/broad-phase` | None declared |

If installation reports `n:physics` missing, check the provider in [`n:physics`](../README.md) before changing the consumer.

For a Sequence, inspect `physicsCollisionDetectionResult.normalize` from `collision-detection-result-kit`. Match its ports before binding a step.

- Inputs — `value (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — body or collider lifecycle ownership, constraint or impulse solving, contact manifolds or trigger events, gameplay collision reactions, provider-native acceleration structures.
<!-- End generated domain guide. -->
