<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Physics Body · `n:physics:body`

Own portable provider-neutral body identity, state, mass properties, sleep state, lifecycle, and exact-once registry mutations.

[Physics exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:physics:body body-identity-kit` from the checkout root. Look for `createBodyIdentityKit` and its public entry.

- Required tokens — `n:physics`, `physics:command-schema`, `physics:event-schema`, `physics:state-schema`
- Optional tokens — None declared
- Contract evidence — [core-physics-canonical-domain-contract-smoke.mjs](../../../../tests/core-domains/core-physics-canonical-domain-contract-smoke.mjs)

Public entry   `nexusengine/domains/physics/body`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`body-identity-kit`](kits/body-identity-kit/index.js) | `createBodyIdentityKit` from `nexusengine/domains/physics/body/identity` | `n:physics` |
| [`body-type-kit`](kits/body-type-kit/index.js) | `createBodyTypeKit` from `nexusengine/domains/physics/body/type` | `n:physics` |
| [`body-pose-kit`](kits/body-pose-kit/index.js) | `createBodyPoseKit` from `nexusengine/domains/physics/body/pose` | `n:physics` |
| [`body-velocity-kit`](kits/body-velocity-kit/index.js) | `createBodyVelocityKit` from `nexusengine/domains/physics/body/velocity` | `n:physics` |
| [`body-force-kit`](kits/body-force-kit/index.js) | `createBodyForceKit` from `nexusengine/domains/physics/body/force` | `n:physics` |
| [`body-mass-kit`](kits/body-mass-kit/index.js) | `createBodyMassKit` from `nexusengine/domains/physics/body/mass` | `n:physics` |
| [`body-inertia-kit`](kits/body-inertia-kit/index.js) | `createBodyInertiaKit` from `nexusengine/domains/physics/body/inertia` | `n:physics` |
| [`body-damping-kit`](kits/body-damping-kit/index.js) | `createBodyDampingKit` from `nexusengine/domains/physics/body/damping` | `n:physics` |
| [`body-sleep-kit`](kits/body-sleep-kit/index.js) | `createBodySleepKit` from `nexusengine/domains/physics/body/sleep` | `n:physics` |
| [`body-wake-kit`](kits/body-wake-kit/index.js) | `createBodyWakeKit` from `nexusengine/domains/physics/body/wake` | `n:physics` |
| [`body-lifecycle-kit`](kits/body-lifecycle-kit/index.js) | `createBodyLifecycleKit` from `nexusengine/domains/physics/body/lifecycle` | `n:physics` |
| [`body-state-kit`](kits/body-state-kit/index.js) | `createBodyStateKit` from `nexusengine/domains/physics/body/state` | `n:physics`, `physics:body-damping`, `physics:body-force`, `physics:body-identity`, `physics:body-inertia`, `physics:body-lifecycle`, `physics:body-mass`, `physics:body-pose`, `physics:body-sleep`, `physics:body-type`, `physics:body-velocity` |
| [`body-registry-kit`](kits/body-registry-kit/index.js) | `createBodyRegistryKit` from `nexusengine/domains/physics/body/registry` | `n:physics`, `physics:body-lifecycle`, `physics:body-sleep`, `physics:body-state`, `physics:body-wake`, `physics:command-schema`, `physics:event-schema`, `physics:state-schema` |

If installation reports `n:physics` missing, check the provider in [`n:physics`](../README.md) before changing the consumer.

For a Sequence, inspect `physicsBodyIdentity.inspect` from `body-identity-kit`. Match its ports before binding a step.

- Inputs — `input (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — actor or gameplay state, collision detection or contact solving, motion integration, provider-native body handles, shape or collider geometry.
<!-- End generated domain guide. -->
