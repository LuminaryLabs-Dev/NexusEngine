<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Physics Collider · `n:physics:collider`

Own portable collider identity, attachment, filtering, sensor semantics, lifecycle, and exact-once records.

[Physics exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:physics:collider collider-identity-kit` from the checkout root. Look for `createColliderIdentityKit` and its public entry.

- Required tokens — `n:physics`, `physics:body-registry`, `physics:command-schema`, `physics:event-schema`, `physics:material-registry`, `physics:shape-registry`, `physics:state-schema`
- Optional tokens — None declared
- Contract evidence — [core-physics-collider-smoke.mjs](../../../../tests/core-domains/core-physics-collider-smoke.mjs)

Public entry   `nexusengine/domains/physics/collider`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`collider-identity-kit`](kits/collider-identity-kit/index.js) | `createColliderIdentityKit` from `nexusengine/domains/physics/collider/identity` | `n:physics` |
| [`collider-attachment-kit`](kits/collider-attachment-kit/index.js) | `createColliderAttachmentKit` from `nexusengine/domains/physics/collider/attachment` | `n:physics`, `physics:body-registry`, `physics:shape-registry` |
| [`collider-pose-kit`](kits/collider-pose-kit/index.js) | `createColliderPoseKit` from `nexusengine/domains/physics/collider/pose` | `n:physics` |
| [`collider-material-kit`](kits/collider-material-kit/index.js) | `createColliderMaterialKit` from `nexusengine/domains/physics/collider/material` | `n:physics`, `physics:material-registry` |
| [`collision-layer-kit`](kits/collision-layer-kit/index.js) | `createCollisionLayerKit` from `nexusengine/domains/physics/collider/layer` | `n:physics` |
| [`collision-mask-kit`](kits/collision-mask-kit/index.js) | `createCollisionMaskKit` from `nexusengine/domains/physics/collider/mask` | `n:physics` |
| [`collision-group-kit`](kits/collision-group-kit/index.js) | `createCollisionGroupKit` from `nexusengine/domains/physics/collider/group` | `n:physics`, `physics:collision-layer`, `physics:collision-mask` |
| [`collider-filter-kit`](kits/collider-filter-kit/index.js) | `createColliderFilterKit` from `nexusengine/domains/physics/collider/filter` | `n:physics`, `physics:collision-group`, `physics:collision-layer`, `physics:collision-mask` |
| [`sensor-collider-kit`](kits/sensor-collider-kit/index.js) | `createSensorColliderKit` from `nexusengine/domains/physics/collider/sensor` | `n:physics` |
| [`trigger-collider-kit`](kits/trigger-collider-kit/index.js) | `createTriggerColliderKit` from `nexusengine/domains/physics/collider/trigger` | `n:physics`, `physics:sensor-collider` |
| [`collider-lifecycle-kit`](kits/collider-lifecycle-kit/index.js) | `createColliderLifecycleKit` from `nexusengine/domains/physics/collider/lifecycle` | `n:physics` |
| [`collider-registry-kit`](kits/collider-registry-kit/index.js) | `createColliderRegistryKit` from `nexusengine/domains/physics/collider/registry` | `n:physics`, `physics:body-registry`, `physics:collider-attachment`, `physics:collider-filter`, `physics:collider-identity`, `physics:collider-lifecycle`, `physics:collider-material`, `physics:collider-pose`, `physics:command-schema`, `physics:event-schema`, `physics:material-registry`, `physics:sensor-collider`, `physics:shape-registry`, `physics:state-schema`, `physics:trigger-collider` |

If installation reports `n:physics` missing, check the provider in [`n:physics`](../README.md) before changing the consumer.

For a Sequence, inspect `physicsColliderIdentity.inspect` from `collider-identity-kit`. Match its ports before binding a step.

- Inputs — `input (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — collision detection or contact generation, contact or constraint solving, gameplay trigger consequences, provider-native collider handles, render geometry or GPU resources.
<!-- End generated domain guide. -->
