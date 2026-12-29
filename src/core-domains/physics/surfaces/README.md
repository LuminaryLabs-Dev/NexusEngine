<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Physics Surfaces · `n:physics:surfaces`

Surface interaction and fluid response.

[Physics exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:physics:surfaces ground-contact-kit` from the checkout root. Look for `createGroundContactKit` and its public entry.

- Required tokens — `n:physics`, `physics:collider-registry`, `physics:ground-query`, `physics:world`
- Optional tokens — None declared
- Contract evidence — [core-physics-foundations-integration.mjs](../../../../tests/core-domains/core-physics-foundations-integration.mjs), [core-surface-frame-scene.mjs](../../../../tests/core-domains/core-surface-frame-scene.mjs)

Public entry   `nexusengine/domains/physics/surfaces`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`ground-contact-kit`](kits/ground-contact-kit/index.js) | `createGroundContactKit` from `nexusengine/domains/physics/surfaces/ground-contact` | None declared |
| [`slope-contact-kit`](kits/slope-contact-kit/index.js) | `createSlopeContactKit` from `nexusengine/domains/physics/surfaces/slope-contact` | None declared |
| [`terrain-collision-kit`](kits/terrain-collision-kit/index.js) | `createTerrainCollisionKit` from `nexusengine/domains/physics/surfaces/terrain-collision` | None declared |
| [`heightfield-collision-kit`](kits/heightfield-collision-kit/index.js) | `createHeightfieldCollisionKit` from `nexusengine/domains/physics/surfaces/heightfield-collision` | None declared |
| [`mesh-surface-contact-kit`](kits/mesh-surface-contact-kit/index.js) | `createMeshSurfaceContactKit` from `nexusengine/domains/physics/surfaces/mesh-surface-contact` | None declared |
| [`water-contact-kit`](kits/water-contact-kit/index.js) | `createWaterContactKit` from `nexusengine/domains/physics/surfaces/water-contact` | None declared |
| [`buoyancy-query-kit`](kits/buoyancy-query-kit/index.js) | `createBuoyancyQueryKit` from `nexusengine/domains/physics/surfaces/buoyancy-query` | None declared |
| [`drag-response-kit`](kits/drag-response-kit/index.js) | `createDragResponseKit` from `nexusengine/domains/physics/surfaces/drag-response` | None declared |
| [`surface-classification-kit`](kits/surface-classification-kit/index.js) | `createSurfaceClassificationKit` from `nexusengine/domains/physics/surfaces/surface-classification` | None declared |

For a Sequence, inspect `physicsGroundContact.evaluate` from `ground-contact-kit`. Match its ports before binding a step.

- Inputs — `scene (data)`, `origin (data)`, `reach (data)`, `filter (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — world generation and water simulation.
<!-- End generated domain guide. -->
