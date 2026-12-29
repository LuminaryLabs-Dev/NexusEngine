<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Physics Articulation · `n:physics:articulation`

Resolve rig ownership, projected joint controls and inverse dynamics.

[Physics exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:physics:articulation articulation-tree-kit` from the checkout root. Look for `createArticulationTreeKit` and its public entry.

- Required tokens — `n:physics`
- Optional tokens — None declared
- Contract evidence — [core-physics-qualification-public.mjs](../../../../tests/core-domains/core-physics-qualification-public.mjs)

Public entry   `nexusengine/domains/physics/articulation`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`articulation-tree-kit`](kits/articulation-tree-kit/index.js) | `createArticulationTreeKit` from `nexusengine/domains/physics/articulation/articulation-tree` | None declared |
| [`articulation-registry-kit`](kits/articulation-registry-kit/index.js) | `createArticulationRegistryKit` from `nexusengine/domains/physics/articulation/articulation-registry` | None declared |
| [`articulated-body-kit`](kits/articulated-body-kit/index.js) | `createArticulatedBodyKit` from `nexusengine/domains/physics/articulation/articulated-body` | None declared |
| [`inverse-dynamics-kit`](kits/inverse-dynamics-kit/index.js) | `createInverseDynamicsKit` from `nexusengine/domains/physics/articulation/inverse-dynamics` | None declared |
| [`joint-state-kit`](kits/joint-state-kit/index.js) | `createJointStateKit` from `nexusengine/domains/physics/articulation/joint-state` | None declared |
| [`joint-limit-kit`](kits/joint-limit-kit/index.js) | `createJointLimitKit` from `nexusengine/domains/physics/articulation/joint-limit` | None declared |
| [`joint-motor-kit`](kits/joint-motor-kit/index.js) | `createJointMotorKit` from `nexusengine/domains/physics/articulation/joint-motor` | None declared |
| [`articulated-drive-kit`](kits/articulated-drive-kit/index.js) | `createArticulatedDriveKit` from `nexusengine/domains/physics/articulation/articulated-drive` | None declared |

For a Sequence, inspect `physicsArticulationTree.articulationTree` from `articulation-tree-kit`. Match its ports before binding a step.

- Inputs — `input (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — external backend ownership, gameplay policy.
<!-- End generated domain guide. -->
