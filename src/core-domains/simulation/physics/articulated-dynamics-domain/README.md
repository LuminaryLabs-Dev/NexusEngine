<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Simulation Articulated Physics · `n:simulation:physics:articulated`

Own articulated body topology, joint dynamics inputs, and backend-neutral articulation state.

Parent   [`n:simulation:physics`](../README.md)   ·   [Simulation exercise](../../README.md#try-it)   ·   [All domains](../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:simulation:physics:articulated articulated-physics-kit` from the checkout root. Look for `createArticulatedDynamicsDomain` and its public entry.

- Required tokens — `n:simulation:physics`
- Optional tokens — None declared
- Contract evidence — [core-physics-domain-smoke.mjs](../../../../../tests/core-domains/core-physics-domain-smoke.mjs), [core-physics-provider-smoke.mjs](../../../../../tests/core-kits/core-physics-provider-smoke.mjs)

Public entry   `nexusengine/domains/simulation/physics/articulated`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`articulated-physics-kit`](index.js) | `createArticulatedDynamicsDomain` from `nexusengine/domains/simulation/physics/articulated` | `n:simulation:physics` |
| [`articulated-motion-drive-adapter-kit`](../adapters/articulated-motion-drive-adapter/index.js) | `createArticulatedMotionDriveAdapter` from `nexusengine/domains/simulation/adapters/articulated-drive` | `motion:articulated-plan`, `physics:articulated-dynamics` |

If installation reports `n:simulation:physics` missing, check the provider in [`n:simulation:physics`](../README.md) before changing the consumer.

For a Sequence, inspect `articulatedPhysics.getArticulation` from `articulated-physics-kit`. Match its ports before binding a step.

- Inputs — `id (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — character policy, physics backend, rig animation.
<!-- End generated domain guide. -->
