<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Physics Shape · `n:physics:shape`

Own portable provider-neutral collision-shape identity, geometry descriptors, validation, and exact-once registration.

[Physics exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:physics:shape shape-identity-kit` from the checkout root. Look for `createShapeIdentityKit` and its public entry.

- Required tokens — `n:physics`, `physics:command-schema`, `physics:state-schema`
- Optional tokens — None declared
- Contract evidence — [core-physics-canonical-domain-contract-smoke.mjs](../../../../tests/core-domains/core-physics-canonical-domain-contract-smoke.mjs)

Public entry   `nexusengine/domains/physics/shape`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`shape-identity-kit`](kits/shape-identity/index.js) | `createShapeIdentityKit` from `nexusengine/domains/physics/shape/identity` | `n:physics` |
| [`shape-validation-kit`](kits/shape-validation/index.js) | `createShapeValidationKit` from `nexusengine/domains/physics/shape/validation` | `n:physics` |
| [`sphere-shape-kit`](kits/sphere-shape/index.js) | `createSphereShapeKit` from `nexusengine/domains/physics/shape/sphere` | `n:physics` |
| [`box-shape-kit`](kits/box-shape/index.js) | `createBoxShapeKit` from `nexusengine/domains/physics/shape/box` | `n:physics` |
| [`capsule-shape-kit`](kits/capsule-shape/index.js) | `createCapsuleShapeKit` from `nexusengine/domains/physics/shape/capsule` | `n:physics` |
| [`cylinder-shape-kit`](kits/cylinder-shape/index.js) | `createCylinderShapeKit` from `nexusengine/domains/physics/shape/cylinder` | `n:physics` |
| [`cone-shape-kit`](kits/cone-shape/index.js) | `createConeShapeKit` from `nexusengine/domains/physics/shape/cone` | `n:physics` |
| [`plane-shape-kit`](kits/plane-shape/index.js) | `createPlaneShapeKit` from `nexusengine/domains/physics/shape/plane` | `n:physics` |
| [`convex-shape-kit`](kits/convex-shape/index.js) | `createConvexShapeKit` from `nexusengine/domains/physics/shape/convex` | `n:physics` |
| [`triangle-mesh-shape-kit`](kits/triangle-mesh-shape/index.js) | `createTriangleMeshShapeKit` from `nexusengine/domains/physics/shape/triangle-mesh` | `n:physics` |
| [`heightfield-shape-kit`](kits/heightfield-shape/index.js) | `createHeightfieldShapeKit` from `nexusengine/domains/physics/shape/heightfield` | `n:physics` |
| [`compound-shape-kit`](kits/compound-shape/index.js) | `createCompoundShapeKit` from `nexusengine/domains/physics/shape/compound` | `n:physics` |
| [`scaled-shape-kit`](kits/scaled-shape/index.js) | `createScaledShapeKit` from `nexusengine/domains/physics/shape/scaled` | `n:physics` |
| [`shape-registry-kit`](kits/shape-registry/index.js) | `createShapeRegistryKit` from `nexusengine/domains/physics/shape/registry` | `n:physics`, `physics:shape-validation` |

If installation reports `n:physics` missing, check the provider in [`n:physics`](../README.md) before changing the consumer.

For a Sequence, inspect `shapeIdentity.inspect` from `shape-identity-kit`. Match its ports before binding a step.

- Inputs — `input (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — authored level geometry, collision detection, contact generation or solving, provider shape objects, render geometry or GPU resources.
<!-- End generated domain guide. -->
