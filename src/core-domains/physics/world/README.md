<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Physics World · `n:physics:world`

Own portable solver-facing Physics world records, physical fields, Physics time scales, and physical simulation regions.

[Physics exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:physics:world physics-world-settings-kit` from the checkout root. Look for `createPhysicsWorldSettingsKit` and its public entry.

- Required tokens — `n:physics`, `physics:command-schema`, `physics:event-schema`, `physics:state-schema`
- Optional tokens — None declared
- Contract evidence — [core-physics-canonical-domain-contract-smoke.mjs](../../../../tests/core-domains/core-physics-canonical-domain-contract-smoke.mjs)

Public entry   `nexusengine/domains/physics/world`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`physics-world-settings-kit`](kits/physics-world-settings-kit/index.js) | `createPhysicsWorldSettingsKit` from `nexusengine/domains/physics/world/settings` | `n:physics` |
| [`gravity-field-kit`](kits/gravity-field-kit/index.js) | `createGravityFieldKit` from `nexusengine/domains/physics/world/gravity-field` | `n:physics`, `physics:command-schema`, `physics:event-schema`, `physics:state-schema` |
| [`force-field-kit`](kits/force-field-kit/index.js) | `createForceFieldKit` from `nexusengine/domains/physics/world/force-field` | `n:physics`, `physics:command-schema`, `physics:event-schema`, `physics:state-schema` |
| [`wind-field-kit`](kits/wind-field-kit/index.js) | `createWindFieldKit` from `nexusengine/domains/physics/world/wind-field` | `n:physics`, `physics:command-schema`, `physics:event-schema`, `physics:state-schema` |
| [`time-scale-kit`](kits/time-scale-kit/index.js) | `createTimeScaleKit` from `nexusengine/domains/physics/world/time-scale` | `n:physics`, `physics:command-schema`, `physics:event-schema`, `physics:state-schema` |
| [`simulation-region-kit`](kits/simulation-region-kit/index.js) | `createSimulationRegionKit` from `nexusengine/domains/physics/world/simulation-region` | `n:physics`, `physics:command-schema`, `physics:event-schema`, `physics:state-schema` |
| [`physics-world-kit`](kits/physics-world-kit/index.js) | `createPhysicsWorldKit` from `nexusengine/domains/physics/world/registry` | `n:physics`, `physics:command-schema`, `physics:event-schema`, `physics:force-field`, `physics:gravity-field`, `physics:simulation-region`, `physics:state-schema`, `physics:time-scale`, `physics:wind-field`, `physics:world-settings` |

If installation reports `n:physics` missing, check the provider in [`n:physics`](../README.md) before changing the consumer.

For a Sequence, inspect `physicsWorldSettings.inspect` from `physics-world-settings-kit`. Match its ports before binding a step.

- Inputs — `input (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — Runtime scheduling or clock ownership, authored weather or climate evolution, body, collider, contact, or solver state, concrete provider execution, semantic World regions or game routes, visual wind effects or renderer resources.
<!-- End generated domain guide. -->
