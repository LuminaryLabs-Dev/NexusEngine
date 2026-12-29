<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Physics Integration · `n:physics:integration`

Bind World and Simulation inputs and publish committed Physics frames.

[Physics exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:physics:integration spatial-transform-sync-kit` from the checkout root. Look for `createSpatialTransformSyncKit` and its public entry.

- Required tokens — `n:physics`
- Optional tokens — None declared
- Contract evidence — [core-physics-qualification-public.mjs](../../../../tests/core-domains/core-physics-qualification-public.mjs)

Public entry   `nexusengine/domains/physics/integration`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`spatial-transform-sync-kit`](kits/spatial-transform-sync-kit/index.js) | `createSpatialTransformSyncKit` from `nexusengine/domains/physics/integration/spatial-transform-sync` | None declared |
| [`object-shape-sync-kit`](kits/object-shape-sync-kit/index.js) | `createObjectShapeSyncKit` from `nexusengine/domains/physics/integration/object-shape-sync` | None declared |
| [`actor-body-sync-kit`](kits/actor-body-sync-kit/index.js) | `createActorBodySyncKit` from `nexusengine/domains/physics/integration/actor-body-sync` | None declared |
| [`motion-intent-sync-kit`](kits/motion-intent-sync-kit/index.js) | `createMotionIntentSyncKit` from `nexusengine/domains/physics/integration/motion-intent-sync` | None declared |
| [`world-surface-sync-kit`](kits/world-surface-sync-kit/index.js) | `createWorldSurfaceSyncKit` from `nexusengine/domains/physics/integration/world-surface-sync` | None declared |
| [`terrain-collider-sync-kit`](kits/terrain-collider-sync-kit/index.js) | `createTerrainColliderSyncKit` from `nexusengine/domains/physics/integration/terrain-collider-sync` | None declared |
| [`physics-output-state-kit`](kits/physics-output-state-kit/index.js) | `createPhysicsOutputStateKit` from `nexusengine/domains/physics/integration/physics-output-state` | None declared |

For a Sequence, inspect `physicsSpatialTransformSync.bootstrapBody` from `spatial-transform-sync-kit`. Match its ports before binding a step.

- Inputs — `n (data)`
- Optional inputs — `options (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — external backend ownership, gameplay policy.
<!-- End generated domain guide. -->
