<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Physics Queries · `n:physics:queries`

Deterministic spatial queries over collider poses.

[Physics exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:physics:queries raycast-kit` from the checkout root. Look for `createRaycastKit` and its public entry.

- Required tokens — `n:physics`, `physics:collider-registry`, `physics:narrow-phase`
- Optional tokens — None declared
- Contract evidence — [core-physics-queries.mjs](../../../../tests/core-domains/core-physics-queries.mjs)

Public entry   `nexusengine/domains/physics/queries`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`raycast-kit`](kits/raycast-kit/index.js) | `createRaycastKit` from `nexusengine/domains/physics/queries/raycast` | None declared |
| [`multi-raycast-kit`](kits/multi-raycast-kit/index.js) | `createMultiRaycastKit` from `nexusengine/domains/physics/queries/multi-raycast` | None declared |
| [`shapecast-kit`](kits/shapecast-kit/index.js) | `createShapecastKit` from `nexusengine/domains/physics/queries/shapecast` | None declared |
| [`sweep-query-kit`](kits/sweep-query-kit/index.js) | `createSweepQueryKit` from `nexusengine/domains/physics/queries/sweep-query` | None declared |
| [`overlap-query-kit`](kits/overlap-query-kit/index.js) | `createOverlapQueryKit` from `nexusengine/domains/physics/queries/overlap-query` | None declared |
| [`point-query-kit`](kits/point-query-kit/index.js) | `createPointQueryKit` from `nexusengine/domains/physics/queries/point-query` | None declared |
| [`closest-point-query-kit`](kits/closest-point-query-kit/index.js) | `createClosestPointQueryKit` from `nexusengine/domains/physics/queries/closest-point-query` | None declared |
| [`distance-query-kit`](kits/distance-query-kit/index.js) | `createDistanceQueryKit` from `nexusengine/domains/physics/queries/distance-query` | None declared |
| [`visibility-query-kit`](kits/visibility-query-kit/index.js) | `createVisibilityQueryKit` from `nexusengine/domains/physics/queries/visibility-query` | None declared |
| [`ground-query-kit`](kits/ground-query-kit/index.js) | `createGroundQueryKit` from `nexusengine/domains/physics/queries/ground-query` | None declared |
| [`query-filter-kit`](kits/query-filter-kit/index.js) | `createQueryFilterKit` from `nexusengine/domains/physics/queries/query-filter` | None declared |

For a Sequence, inspect `physicsRaycast.query` from `raycast-kit`. Match its ports before binding a step.

- Inputs — `scene (data)`, `request (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — world mutation or provider ownership.
<!-- End generated domain guide. -->
